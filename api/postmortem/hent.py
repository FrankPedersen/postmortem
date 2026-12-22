"""Hentning fra resultater.bridge.dk (analyserne) og medlemmer.bridge.dk (spillersiden til DBf-opslaget). Kun de to
værter hver for sig; omdirigeringer til andre værter følges ikke."""
import urllib.error
import urllib.parse
import urllib.request

VAERT = 'resultater.bridge.dk'
MEDLEMMER = 'medlemmer.bridge.dk'
TIDSGRAENSE = 35  # sekunder pr. side; en analyse henter op til tre sider efter hinanden og skal nå under functionTimeout (host.json)


class IkkeBridgeDk(ValueError):
    """Adressen er ikke https://resultater.bridge.dk/…"""


def er_bridge_dk(url, vaert=VAERT):
    try:
        dele = urllib.parse.urlsplit(url)
    except (TypeError, ValueError):
        return False
    return dele.scheme == 'https' and dele.hostname == vaert and not dele.username and not dele.password


class _KunBridgeDk(urllib.request.HTTPRedirectHandler):
    """Følger kun omdirigeringer, der bliver på samme vært."""

    def __init__(self, vaert=VAERT):
        self.vaert = vaert

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not er_bridge_dk(newurl, self.vaert):
            raise IkkeBridgeDk(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_opener = urllib.request.build_opener(_KunBridgeDk(VAERT))
_medlem_opener = urllib.request.build_opener(_KunBridgeDk(MEDLEMMER))


def hent_side(url):
    """Siden som tekst. Rejser IkkeBridgeDk, urllib.error.URLError eller TimeoutError ved fejl."""
    if not er_bridge_dk(url):
        raise IkkeBridgeDk(url)
    req = urllib.request.Request(url, headers={'User-Agent': 'kontraktbridge-postmortem (www.kontraktbridge.dk/postmortem/)'})
    with _opener.open(req, timeout=TIDSGRAENSE) as svar:
        return svar.read().decode('utf-8', errors='replace')


def hent_medlemsside(url):
    """Siden fra medlemmer.bridge.dk som tekst (kun den vært). Rejser IkkeBridgeDk, URLError eller TimeoutError."""
    if not er_bridge_dk(url, MEDLEMMER):
        raise IkkeBridgeDk(url)
    req = urllib.request.Request(url, headers={'User-Agent': 'kontraktbridge-postmortem (www.kontraktbridge.dk/postmortem/)'})
    with _medlem_opener.open(req, timeout=TIDSGRAENSE) as svar:
        return svar.read().decode('utf-8', errors='replace')
