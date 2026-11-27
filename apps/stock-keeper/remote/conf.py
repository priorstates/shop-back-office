"""Stock Keeper: where things are and the settings (Studio's form writes config.json; read on every use)."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (HERE, os.path.dirname(HERE)):           # _components sits beside this file on the server, one up here
    if os.path.isdir(os.path.join(p, '_components')) and p not in sys.path:
        sys.path.insert(0, p)
sys.path.insert(0, os.path.join(HERE, '.studio'))

try:
    import studio_config
except Exception:                                  # running outside a deploy (tests)
    studio_config = None

# The Shop Simulator's folder on the same machine; its streams are in streams/<name>/<YYYYMMDD>.jsonl.
SIM_DIR = os.path.expanduser(os.environ.get('STOCK_KEEPER_SIM', '~/shop-simulator'))
DB = os.path.join(HERE, 'data', 'keeper.db')

DEFAULTS = {
    'reorder_days': 7,       # reorder level = sales over the lead time + this many days (owner decision: 7)
    'cover_days': 14,        # a reorder holds this many days of sales beyond that reserve once it arrives
    'min_level': 3,          # the reorder level never goes below this
    'lead_days': 5,          # supplier lead time when the Simulator has no supplier price for an item
    'opening_stock': 40,     # opening stock per item when the catalog row does not give one
}
STOCK_EVERY = 60             # seconds between rows of the stock stream


def settings():
    s = dict(DEFAULTS)
    got = studio_config.get() if studio_config else {}
    for k, d in DEFAULTS.items():
        try:
            v = float(got.get(k, d))
            s[k] = v if v >= 0 else d
        except (TypeError, ValueError):
            pass
    return s


def write_json(path, obj):
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w') as f:
        json.dump(obj, f)
    os.replace(tmp, path)
