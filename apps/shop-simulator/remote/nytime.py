"""New York local time without needing tz files: US rules (DST from the 2nd Sunday of March to the 1st Sunday of
November, 2:00 local). Uses zoneinfo when the machine has it."""
import datetime as _dt

try:
    from zoneinfo import ZoneInfo
    _NY = ZoneInfo('America/New_York')
    _dt.datetime.now(_NY)
except Exception:                       # no tz data on this machine
    _NY = None


def _nth_sunday(year, month, n):
    d = _dt.date(year, month, 1)
    d += _dt.timedelta(days=(6 - d.weekday()) % 7)
    return d + _dt.timedelta(weeks=n - 1)


def offset(t):
    """Seconds to add to unix time t to get New York wall-clock seconds."""
    if _NY is not None:
        return int(_dt.datetime.fromtimestamp(t, _NY).utcoffset().total_seconds())
    y = _dt.datetime.utcfromtimestamp(t).year
    start = _dt.datetime.combine(_nth_sunday(y, 3, 2), _dt.time(7))    # 2:00 EST = 07:00 UTC
    end = _dt.datetime.combine(_nth_sunday(y, 11, 1), _dt.time(6))     # 2:00 EDT = 06:00 UTC
    u = _dt.datetime.utcfromtimestamp(t)
    return -4 * 3600 if start <= u < end else -5 * 3600


def local(t):
    """A naive datetime of New York wall-clock time."""
    return _dt.datetime.utcfromtimestamp(t + offset(t))


def hour(t):
    return local(t).hour


def day(t):
    return local(t).strftime('%Y-%m-%d')


def at_local(t, hh, mm=0):
    """Unix time of hh:mm New York time on the local day of t."""
    lt = local(t)
    wall = _dt.datetime(lt.year, lt.month, lt.day, hh, mm)
    guess = (wall - _dt.datetime(1970, 1, 1)).total_seconds()
    return guess - offset(guess - offset(t))
