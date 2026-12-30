"""Azure Functions `POST /api/analyse` og `POST /api/kortforloeb` (Python v2-programmeringsmodellen). Al logik ligger i pakken `postmortem`.

Anonym som kontakt-API'et; CORS sættes i Function App'ens platformsindstillinger. Loggen har kun sidetype, status,
antal spil og tid, aldrig navne og aldrig IP-adresser eller deres hash. Timer-funktionen `slet_ip_vinduer` rydder op i
grænsens tabel (postmortem/graense.py).
"""
import json
import logging
import re
import time
import urllib.parse

import azure.functions as func

from postmortem import cache as cache_modul
from postmortem import dbfliste as dbf_modul
from postmortem import dbfregnskab as dbfreg_modul
from postmortem import fremdrift as fremdrift_modul
from postmortem import graense as graense_modul
from postmortem import kortdom as kortdom_modul
from postmortem import kortforloeb as kort_modul
from postmortem import udspil as udspil_modul
from postmortem.slutloeser import TidenUde
from postmortem.analyse import analyser
from postmortem.hent import hent_side

app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)

MAKS_KROP = 4096  # bytes; kroppen er kun {"url": …, "hold": …}
HENT = hent_side
_cache = None
FOR_MANGE = 'For mange analyser lige nu. Prøv igen om lidt.'
HOLDLISTE_SIDE = 'multihold_bordresultater.php'


# Grænsen pr. IP på tværs af instanser (SPEC-postmortem-ip-graense.md, postmortem/graense.py): tælleren står i Table
# Storage. Den hentes fra app-indstillingerne første gang, den bruges; testene sætter GRAENSE selv.
GRAENSE = None
_graense_hentet = False


def graensen():
    global GRAENSE, _graense_hentet
    if GRAENSE is None and not _graense_hentet:
        _graense_hentet = True
        GRAENSE = graense_modul.fra_miljoe()
    return GRAENSE


def klient_ip(req):
    """Klientens IP uden port: Azure sender "ip:port" (IPv6 som "[ip]:port") i X-Forwarded-For. Den sidste adresse er platformens egen."""
    raa = ((req.headers.get('x-forwarded-for') or '').split(',')[-1].strip()
           or (req.headers.get('x-client-ip') or '').strip())
    m = re.fullmatch(r'\[([^\]]+)\](?::\d+)?', raa)
    if m:
        return m.group(1)
    if re.fullmatch(r'[\d.]+:\d+', raa):
        return raa.rsplit(':', 1)[0]
    return raa or None


def er_holdliste(krop):
    """Første kald med et link til Bordresultater uden hold giver holdlisten, som ikke tæller som en analyse."""
    if not isinstance(krop, dict) or krop.get('hold') is not None or not isinstance(krop.get('url'), str):
        return False
    return urllib.parse.urlsplit(krop['url']).path.rsplit('/', 1)[-1] == HOLDLISTE_SIDE


def cache():
    global _cache
    if _cache is None:
        _cache = cache_modul.fra_miljoe()
    return _cache


def svar(status, krop):
    return func.HttpResponse(json.dumps(krop, ensure_ascii=False), status_code=status,
                             mimetype='application/json', charset='utf-8')


@app.route(route='analyse', methods=['POST'])
def analyse(req: func.HttpRequest) -> func.HttpResponse:
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    ip = klient_ip(req)
    if ip and not er_holdliste(krop):
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = g.tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense')
                ud = svar(429, {'fejl': FOR_MANGE})
                ud.headers['Retry-After'] = str(vent)
                return ud
    job = fremdrift_modul.job_af(krop)
    try:
        mere = {'meld': fremdrift_modul.melder(cache(), job)} if job else {}
        status, ud = analyser(krop, hent=HENT, cache=cache(), **mere)
    finally:
        if job:
            fremdrift_modul.slet(cache(), job)
    sidetype = 'vaelg' if 'vaelg' in ud else (ud.get('turnering', {}).get('form') or '-')
    logging.info('postmortem: %s %s, %d spil, %.1f s', status, sidetype, len(ud.get('spil', [])),
                 time.perf_counter() - start)
    return svar(status, ud)


@app.route(route='fremdrift', methods=['POST'])
def fremdrift(req: func.HttpRequest) -> func.HttpResponse:
    """Hvor langt en igangværende analyse er (SPEC-postmortem-4-fremdrift.md). Appen spørger hvert sekund, så kaldet
    logger intet og tæller ikke i grænsen pr. IP; job-nummeret er tilfældigt og kan ikke gættes."""
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        job = fremdrift_modul.job_af(json.loads(raa.decode('utf-8')))
    except (UnicodeDecodeError, ValueError):
        job = None
    if job is None:
        return svar(400, {'fejl': 'Ugyldigt job'})
    return svar(200, fremdrift_modul.hent(cache(), job))


@app.route(route='kortforloeb', methods=['POST'])
def kortforloeb(req: func.HttpRequest) -> func.HttpResponse:
    """Kort for kort (SPEC-postmortem-2c-kort-for-kort.md): hele det tastede forløb i ét kald, med egen tæller pr. IP
    (samme tabel, anden nøgle, så den ikke tager af analyserne). Loggen har kun status, antal kort og tid."""
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    try:
        noegle = kort_modul.noegle(krop)
    except kort_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    antal = len(krop['forloeb'])
    c = cache()
    fundet = c.get(noegle)
    if fundet is not None:
        logging.info('postmortem: 200 kortforloeb, %d kort, cache, %.1f s', antal, time.perf_counter() - start)
        return svar(200, fundet)
    ip = klient_ip(req)
    if ip:
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = graense_modul.IpGraense(g.tabel, g.noegle + b'|kortforloeb', g.maks, g.ur).tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense kortforloeb')
                ud = svar(429, {'fejl': FOR_MANGE})
                ud.headers['Retry-After'] = str(vent)
                return ud
    try:
        ud = kort_modul.regn(krop)
    except kort_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    except TidenUde:
        logging.warning('postmortem: 503 kortforloeb, %d kort, tiden var ude', antal)
        return svar(503, {'fejl': 'Beregningen tog for lang tid. Prøv igen om lidt.'})
    c.set(noegle, ud)
    logging.info('postmortem: 200 kortforloeb, %d kort, %.1f s', antal, time.perf_counter() - start)
    return svar(200, ud)


DBF_MAKS = 20  # opslag pr. IP pr. 10 minutter; egen tæller, så den ikke tager af analyserne


@app.route(route='dbfliste', methods=['POST'])
def dbfliste(req: func.HttpRequest) -> func.HttpResponse:
    """DBf-opslaget: nummer ind, de 10 seneste turneringer (eller en periodes) ud (postmortem/dbfliste.py). Én hentning hos bridge.dk, ingen
    navne i svaret, ingen cache af spillersiden. Loggen har kun status og antal rækker, aldrig nummeret."""
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    try:
        dbf_modul.nummer(krop)
        dbf_modul.periode(krop)
    except dbf_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    ip = klient_ip(req)
    if ip:
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = graense_modul.IpGraense(g.tabel, g.noegle + b'|dbfliste', DBF_MAKS, g.ur).tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense dbfliste')
                ud = svar(429, {'fejl': 'For mange opslag lige nu. Prøv igen om lidt.'})
                ud.headers['Retry-After'] = str(vent)
                return ud
    status, ud = dbf_modul.liste(krop)
    logging.info('postmortem: %d dbfliste, %d rækker, %.1f s', status, len(ud.get('turneringer', [])),
                 time.perf_counter() - start)
    return svar(status, ud)


@app.route(route='dbfregnskab', methods=['POST'])
def dbfregnskab(req: func.HttpRequest) -> func.HttpResponse:
    """DBf-opslaget, trin 2 (postmortem/dbfregnskab.py): fra en turnering på spillerlisten til linket til Personligt
    regnskab. Brugeren vælger underklub første gang (svaret har så `underklubber`). Ingen navne læses, `pairno` caches
    aldrig, og loggen har kun status og tid, aldrig nummeret."""
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    try:
        dbfreg_modul.laes_krop(krop)
    except dbfreg_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    ip = klient_ip(req)
    if ip:
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = graense_modul.IpGraense(g.tabel, g.noegle + b'|dbfregnskab', DBF_MAKS, g.ur).tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense dbfregnskab')
                ud = svar(429, {'fejl': 'For mange opslag lige nu. Prøv igen om lidt.'})
                ud.headers['Retry-After'] = str(vent)
                return ud
    status, ud = dbfreg_modul.find(krop, cache=cache())
    logging.info('postmortem: %d dbfregnskab, %.1f s', status, time.perf_counter() - start)
    return svar(status, ud)


UDSPIL_MAKS = 40  # pakker á 250 giv pr. IP pr. 10 minutter; egen tæller


@app.route(route='udspil', methods=['POST'])
def udspil(req: func.HttpRequest) -> func.HttpResponse:
    """Udspilsanalysen (SPEC-postmortem-5-udspilsanalyse.md): én pakke giv pr. kald. Loggen har kun status, pakke og tid,
    aldrig hånden."""
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    try:
        noegle = udspil_modul.noegle(krop)
    except udspil_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    c = cache()
    fundet = c.get(noegle)
    if fundet is not None:
        logging.info('postmortem: 200 udspil, pakke %d, cache, %.1f s', krop['pakke'], time.perf_counter() - start)
        return svar(200, fundet)
    ip = klient_ip(req)
    if ip:
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = graense_modul.IpGraense(g.tabel, g.noegle + b'|udspil', UDSPIL_MAKS, g.ur).tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense udspil')
                ud = svar(429, {'fejl': FOR_MANGE})
                ud.headers['Retry-After'] = str(vent)
                return ud
    try:
        ud = udspil_modul.regn(krop)
    except udspil_modul.Umulige as e:
        return svar(422, {'fejl': str(e)})
    except udspil_modul.TidenUde:
        logging.warning('postmortem: 503 udspil, tiden var ude')
        return svar(503, {'fejl': 'Beregningen tog for lang tid. Prøv igen om lidt.'})
    c.set(noegle, ud)
    logging.info('postmortem: 200 udspil, pakke %d, %.1f s', krop['pakke'], time.perf_counter() - start)
    return svar(200, ud)


@app.route(route='kortdom', methods=['POST'])
def kortdom(req: func.HttpRequest) -> func.HttpResponse:
    """Dom på hvert kort (SPEC-postmortem-6-kortdom.md): ét kald pr. spil, egen tæller. Loggen har kun status, antal kort
    og tid, aldrig hænder."""
    start = time.perf_counter()
    raa = req.get_body() or b''
    if len(raa) > MAKS_KROP:
        return svar(413, {'fejl': 'Forespørgslen er for stor'})
    try:
        krop = json.loads(raa.decode('utf-8'))
    except (UnicodeDecodeError, ValueError):
        krop = None
    try:
        noegle = kortdom_modul.noegle(krop)
    except kortdom_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    antal = len(krop['forloeb'])
    c = cache()
    fundet = c.get(noegle)
    if fundet is not None:
        logging.info('postmortem: 200 kortdom, %d kort, cache, %.1f s', antal, time.perf_counter() - start)
        return svar(200, fundet)
    ip = klient_ip(req)
    if ip:
        g = graensen()
        if g is None:
            logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        else:
            vent = graense_modul.IpGraense(g.tabel, g.noegle + b'|kortdom', g.maks, g.ur).tillad(ip)
            if vent is not None:
                logging.info('postmortem: 429 graense kortdom')
                ud = svar(429, {'fejl': FOR_MANGE})
                ud.headers['Retry-After'] = str(vent)
                return ud
    try:
        ud = kortdom_modul.regn(krop)
    except kortdom_modul.Ugyldigt as e:
        return svar(400, {'fejl': str(e)})
    except kortdom_modul.Umulige as e:
        return svar(422, {'fejl': str(e)})
    except kortdom_modul.TidenUde:
        logging.warning('postmortem: 503 kortdom, %d kort, tiden var ude', antal)
        return svar(503, {'fejl': 'Beregningen tog for lang tid. Prøv igen om lidt.'})
    c.set(noegle, ud)
    logging.info('postmortem: 200 kortdom, %d kort, %.1f s', antal, time.perf_counter() - start)
    return svar(200, ud)


@app.timer_trigger(schedule='0 */5 * * * *', arg_name='timer', run_on_startup=False, use_monitor=False)
def slet_ip_vinduer(timer: func.TimerRequest) -> None:
    """Sletter tællerens vinduer, når de er mindst 15 minutter gamle, så en hash af en IP står højst 20 minutter."""
    g = graensen()
    if g is None:
        logging.warning('postmortem: graensen er slået fra (IP_HASH_KEY eller lageret mangler)')
        return
    try:
        logging.info('postmortem: slettede %d gamle vinduer', g.slet_gamle())
    except Exception as e:
        logging.warning('postmortem: sletning af vinduer fejlede (%s)', type(e).__name__)
