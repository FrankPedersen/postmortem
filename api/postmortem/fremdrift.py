"""Fremdriften under en analyse (SPEC-postmortem-4-fremdrift.md).

Appen sender et tilfældigt job-nummer med kaldet til analysen og spørger imens, hvor langt den er. Kun trinnet og to
tal gemmes (i cachen under job-nummeret), og de slettes, når analysen er færdig. En fejl her må aldrig vælte analysen.
"""
import logging
import re

JOB = re.compile(r'[0-9a-f]{32}')


def job_af(krop):
    """Job-nummeret i kroppen, eller None, hvis der ikke er et gyldigt."""
    job = krop.get('job') if isinstance(krop, dict) else None
    return job if isinstance(job, str) and JOB.fullmatch(job) else None


def _noegle(job):
    return 'fremdrift/' + job


def melder(cache, job):
    """meld(trin, spil=None, af=None) for jobbet."""
    def meld(trin, spil=None, af=None):
        try:
            cache.set(_noegle(job), {'trin': trin, 'spil': spil, 'af': af})
        except Exception:  # noqa: BLE001
            logging.warning('postmortem: fremdriften kunne ikke gemmes')
    return meld


def hent(cache, job):
    return cache.get(_noegle(job)) or {}


def slet(cache, job):
    try:
        cache.slet(_noegle(job))
    except Exception:  # noqa: BLE001
        logging.warning('postmortem: fremdriften kunne ikke slettes')
