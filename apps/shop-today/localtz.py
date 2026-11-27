"""The shop's time zone, also on a computer with no time-zone database (Python on Windows has none unless the tzdata
package is installed). zone(name) is ZoneInfo(name) when the machine has it; otherwise America/New_York follows the
US rules (daylight time from the 2nd Sunday of March to the 1st Sunday of November, 2:00 local), and any other name
is UTC."""
from datetime import datetime, timedelta, timezone, tzinfo

try:
    from zoneinfo import ZoneInfo
except ImportError:  # pragma: no cover
    ZoneInfo = None


def _nth_sunday(year, month, n):
    d = datetime(year, month, 1)
    d += timedelta(days=(6 - d.weekday()) % 7)
    return d + timedelta(weeks=n - 1)


class USEastern(tzinfo):
    """New York time by the US rules, for when there is no tz database."""

    def _dst_utc(self, utc):  # utc: a naive UTC datetime
        start = _nth_sunday(utc.year, 3, 2).replace(hour=7)    # 2:00 EST = 07:00 UTC
        end = _nth_sunday(utc.year, 11, 1).replace(hour=6)     # 2:00 EDT = 06:00 UTC
        return start <= utc < end

    def _dst_local(self, local, fold=0):  # local: a naive New York wall-clock datetime
        start = _nth_sunday(local.year, 3, 2).replace(hour=2)
        end = _nth_sunday(local.year, 11, 1).replace(hour=2)
        if fold and end - timedelta(hours=1) <= local < end:   # 1:00-2:00 happens twice; fold=1 is the second, standard time
            return False
        return start <= local < end

    def utcoffset(self, dt):
        return timedelta(hours=-4 if self._dst_local(dt.replace(tzinfo=None), dt.fold) else -5)

    def dst(self, dt):
        return timedelta(hours=1 if self._dst_local(dt.replace(tzinfo=None), dt.fold) else 0)

    def tzname(self, dt):
        return 'EDT' if self._dst_local(dt.replace(tzinfo=None), dt.fold) else 'EST'

    def fromutc(self, dt):
        utc = dt.replace(tzinfo=None)
        dst = self._dst_utc(utc)
        local = utc + timedelta(hours=-4 if dst else -5)
        end = _nth_sunday(local.year, 11, 1).replace(hour=2)
        fold = 1 if not dst and end - timedelta(hours=1) <= local < end else 0
        return local.replace(tzinfo=self, fold=fold)

    def __repr__(self):
        return 'USEastern()'


def zone(name='America/New_York'):
    if ZoneInfo is not None:
        try:
            return ZoneInfo(name)
        except Exception:
            pass
    if name == 'America/New_York':
        return USEastern()
    return timezone.utc
