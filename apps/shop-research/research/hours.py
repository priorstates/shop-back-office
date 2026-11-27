"""Study 2: sales by hour and weekday, in the shop's own time (New York)."""
from datetime import datetime
from localtz import zone as ZoneInfo  # ZoneInfo, or US rules where Python has no tz data (Windows)

from _components.shop_model import order_sales, ts

TZ = ZoneInfo('America/New_York')


def study(orders):
    count = [[0] * 24 for _ in range(7)]          # [weekday Mon..Sun][hour]
    sales = [[0.0] * 24 for _ in range(7)]
    dates = [set() for _ in range(7)]
    for o in orders:
        dt = datetime.fromtimestamp(ts(o), TZ)
        w, h = dt.weekday(), dt.hour
        count[w][h] += 1
        sales[w][h] += order_sales(o, include_shipping=False)
        dates[w].add(dt.date())
    ndays = [len(d) or 1 for d in dates]
    # average per day of that weekday, so a weekday seen 9 times is not weighed over one seen 8
    avg = [[round(count[w][h] / ndays[w], 2) for h in range(24)] for w in range(7)]
    avg_sales = [[round(sales[w][h] / ndays[w], 2) for h in range(24)] for w in range(7)]
    by_day = [round(sum(avg_sales[w]), 2) for w in range(7)]
    by_hour = [round(sum(avg_sales[w][h] for w in range(7)) / 7, 2) for h in range(24)]
    total = sum(by_hour) or 1
    peak = max(((w, h) for w in range(7) for h in range(24)), key=lambda x: avg_sales[x[0]][x[1]])
    # the busiest run of 3 hours across the week
    best3 = max(range(22), key=lambda h: sum(by_hour[h:h + 3]))
    quiet = [h for h in range(24) if by_hour[h] < total / 24 * 0.25]
    return {'orders': len(orders), 'avg_orders': avg, 'avg_sales': avg_sales, 'by_day': by_day,
            'by_hour': by_hour, 'peak': {'weekday': peak[0], 'hour': peak[1], 'sales': avg_sales[peak[0]][peak[1]]},
            'best_day': max(range(7), key=lambda w: by_day[w]), 'worst_day': min(range(7), key=lambda w: by_day[w]),
            'best3': {'from': best3, 'share': round(sum(by_hour[best3:best3 + 3]) / total, 3)},
            'quiet': _runs(quiet), 'days_seen': ndays}


def _runs(hours):
    out = []
    for h in hours:
        if out and out[-1][1] == h - 1:
            out[-1][1] = h
        else:
            out.append([h, h])
    return out
