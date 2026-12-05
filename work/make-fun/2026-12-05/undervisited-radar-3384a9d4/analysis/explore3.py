import json, math, os
K = "/home/hatch/workspace/make-fun/2026-12-05/undervisited-radar-3384a9d4/kit/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4-kit/examples/reference"

for cid in ["p01","p06","p09"]:
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    bo = ref["breakouts"]
    byid = {g["id"]: g for g in snap["games"]}
    print(f"== {cid} breakouts (strongest first) ==")
    for bid in bo[:6]:
        g = byid[bid]
        print(f"  {bid} visits={g['visits']} fav={g['favorites']/g['visits']:.3f} sess={g['avg_session_min']} age={g['days_since_release']} d={g['daily_visits']} final={ref['outcomes'][bid]}")
    print(f"== {cid} top non-breakout by last3 rate ==")
    elig = [g for g in snap["games"] if g["visits"] < 25000 and g["id"] not in set(bo)]
    elig.sort(key=lambda g: -sum(g["daily_visits"][-3:]))
    for g in elig[:5]:
        print(f"  {g['id']} visits={g['visits']} fav={g['favorites']/g['visits']:.3f} sess={g['avg_session_min']} age={g['days_since_release']} d={g['daily_visits']} final={ref['outcomes'][g['id']]}")
