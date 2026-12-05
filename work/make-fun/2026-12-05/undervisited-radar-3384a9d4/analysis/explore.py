import json, math, os, statistics
K = "/home/hatch/workspace/make-fun/2026-12-05/undervisited-radar-3384a9d4/kit/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4-kit/examples/reference"

def feats(g):
    d = g["daily_visits"]
    n = len(d)
    last7 = sum(d[-7:]); prev7 = sum(d[:-7]) if n >= 14 else sum(d[:n-7])
    last3 = sum(d[-3:]) / 3
    last1 = d[-1]
    mean = sum(d) / n
    # linear slope (per day) via least squares on last 14
    xs = list(range(n))
    mx = sum(xs)/n
    num = sum((x-mx)*(y-mean) for x, y in zip(xs, d))
    den = sum((x-mx)**2 for x in xs)
    slope = num/den if den else 0
    fav = g["favorites"]/g["visits"] if g["visits"] else 0
    need = (100000 - g["visits"])/30.0
    return {
        "visits": g["visits"], "fav": fav, "sess": g["avg_session_min"],
        "age": g["days_since_release"],
        "last7": last7, "prev7": prev7,
        "g7": (last7/max(prev7,1)),
        "last3": last3, "last1": last1, "mean": mean,
        "slope": slope, "slope_rel": slope/max(mean,1),
        "need": need, "cov7": last3/max(need,1),
        "last1v3": last1/max(last3,1),
        "maxday": max(d)/max(mean,1),
        "d": d,
    }

for cid in [f"p{i:02d}" for i in range(1,13)]:
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    bo = set(ref["breakouts"])
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    # week signal: aggregate daily totals of established (>=25000) games
    est = [g for g in snap["games"] if g["visits"] >= 25000]
    tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
    wk_g = sum(tot[-7:])/max(sum(tot[:7]),1)
    # share of eligible games with last7 > prev7
    grow_share = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
    print(f"{cid} date={snap['snapshot_date']} n={len(snap['games'])} elig={len(elig)} breakouts={len(bo)} wk_growth={wk_g:.3f} grow_share={grow_share:.2f}")
    # feature means for breakouts vs others
    fb = [feats(g) for g in elig if g["id"] in bo]
    fo = [feats(g) for g in elig if g["id"] not in bo]
    def m(lst, k):
        return statistics.mean(x[k] for x in lst) if lst else float('nan')
    for k in ["visits","fav","sess","age","g7","slope_rel","cov7","last1v3","maxday","last3"]:
        print(f"   {k:9s} bo={m(fb,k):9.3f} other={m(fo,k):9.3f}")
