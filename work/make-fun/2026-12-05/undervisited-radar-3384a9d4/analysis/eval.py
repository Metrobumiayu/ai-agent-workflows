import json, math, os, itertools
K = "/home/hatch/workspace/make-fun/2026-12-05/undervisited-radar-3384a9d4/kit/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4-kit/examples/reference"

def dcg(picks, bo):
    if not bo:
        return 1.0 if not picks else 0.0
    w = [1/math.log2(i+2) for i in range(len(picks))]
    num = sum(wi for wi, p in zip(w, picks) if p in bo)
    m = max(len(picks), min(len(bo), 10))
    den = sum(1/math.log2(i+2) for i in range(m))
    return num/den if den else 0.0

def load(cid):
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    return snap, ref

def score_game(g, P):
    d = g["daily_visits"]
    n = len(d)
    # positive days (after release)
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    if not pos:
        return -1e9, 0.0
    # robust recent rate: median of last 3 positive values (in time order, last 3 entries)
    last_vals = [v for _, v in pos[-3:]]
    last_vals_s = sorted(last_vals)
    r = last_vals_s[len(last_vals_s)//2] if len(last_vals_s) % 2 == 1 else 0.5*(last_vals_s[0]+last_vals_s[-1]) if len(last_vals_s)==2 else last_vals_s[1]
    # log-linear slope over positive days, using first vs last third (robust to single spike)
    k = max(1, len(pos)//3)
    first = pos[:k]; last = pos[-k:]
    import math as m
    lf = sum(m.log(v) for _, v in first)/len(first)
    ll = sum(m.log(v) for _, v in last)/len(last)
    ti = sum(i for i, _ in first)/len(first)
    tj = sum(i for i, _ in last)/len(last)
    dt = tj - ti
    s = (ll - lf)/dt if dt > 0 else 0.0
    # spike check: max day vs median of others
    med = sorted(v for _, v in pos)[len(pos)//2]
    spike = max(v for _, v in pos)/max(med, 1)
    # cap growth
    gr = min(max(s, -0.05), P["gcap"])
    # projected 30-day additional visits with growth decay
    tot = 0.0
    rate = r
    for t in range(30):
        tot += rate
        rate *= (1+gr) * P["decay"]
    proj = g["visits"] + tot
    # staying-power multiplier on growth persistence
    fav = g["favorites"]/g["visits"] if g["visits"] else 0
    sess = g["avg_session_min"]
    stay = 1.0 + P["wf"]*(fav-0.05)*10 + P["ws"]*(sess-14)/20
    stay = min(max(stay, 0.5), 1.6)
    proj2 = g["visits"] + tot*stay
    return proj2, proj

def run(P, verbose=False):
    tot_pts = 0; results = {}
    for cid in [f"p{i:02d}" for i in range(1,13)]:
        snap, ref = load(cid)
        bo = ref["breakouts"]
        boset = set(bo)
        elig = [g for g in snap["games"] if g["visits"] < 25000]
        scored = [(score_game(g, P)[0], g["id"]) for g in elig]
        scored.sort(reverse=True)
        # week signal
        est = [g for g in snap["games"] if g["visits"] >= 25000]
        tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
        wk = sum(tot[-7:])/max(sum(tot[:7]),1)
        grow_share = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
        # abstain rule: parameterized
        nstrong = sum(1 for s, _ in scored if s >= P["proj_min"])
        abstain = (grow_share < P["gs_min"]) or (wk < P["wk_min"]) or (nstrong == 0)
        if abstain:
            picks = []
        else:
            picks = [i for s, i in scored if s >= P["proj_min"]][:10]
        sc = dcg(picks, boset)
        passed = sc >= 0.4
        tot_pts += 8 if passed else 0
        results[cid] = (round(sc,3), passed, len(picks), len(bo))
        if verbose:
            print(f"{cid} score={sc:.3f} {'PASS' if passed else 'fail'} picks={len(picks)} bo={len(bo)} gs={grow_share:.2f} wk={wk:.2f} nstrong={nstrong} top={[(i,round(s)) for s,i in scored[:3]]}")
    return tot_pts, results

if __name__ == "__main__":
    P = {"gcap":0.20, "decay":1.0, "wf":0.0, "ws":0.0, "proj_min":100000, "gs_min":0.52, "wk_min":0.0}
    print(run(P, verbose=True))
