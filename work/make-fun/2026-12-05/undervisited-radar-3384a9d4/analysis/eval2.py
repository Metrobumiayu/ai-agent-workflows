import json, math, os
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
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    if not pos:
        return -1e18
    vals = [v for _, v in pos]
    svals = sorted(vals)
    med = svals[len(svals)//2]
    # winsorize: cap each value at cap*median (spike suppression)
    cap = P["wcap"] * max(med, 1)
    w = [(i, min(v, cap)) for i, v in pos]
    # log-linear regression on winsorized values
    xs = [i for i, _ in w]
    ys = [math.log(v) for _, v in w]
    mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
    den = sum((x-mx)**2 for x in xs)
    slope = sum((x-mx)*(y-my) for x, y in zip(xs, ys))/den if den else 0.0
    inter = my - slope*mx
    # level at last day from fit
    r = math.exp(inter + slope*(n-1))
    gr = min(max(slope, -0.05), P["gcap"])
    # staying power: fav and session modulate growth persistence
    fav = g["favorites"]/g["visits"] if g["visits"] else 0.0
    sess = g["avg_session_min"]
    stay = 1.0 + P["wf"]*(fav-0.05) + P["ws"]*(sess-14)/10.0
    stay = min(max(stay, 0.4), 1.8)
    tot = 0.0; rate = r
    for t in range(30):
        tot += rate
        rate *= (1+gr*stay) * P["decay"]
    return g["visits"] + tot

def run(P, verbose=False):
    tot_pts = 0; results = {}
    for cid in [f"p{i:02d}" for i in range(1,13)]:
        snap, ref = load(cid)
        bo = ref["breakouts"]; boset = set(bo)
        elig = [g for g in snap["games"] if g["visits"] < 25000]
        scored = sorted(((score_game(g, P), g["id"]) for g in elig), reverse=True)
        est = [g for g in snap["games"] if g["visits"] >= 25000]
        tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
        wk = sum(tot[-7:])/max(sum(tot[:7]),1)
        grow_share = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
        nstrong = sum(1 for s, _ in scored if s >= P["proj_min"])
        abstain = (grow_share < P["gs_min"]) or (nstrong < P["nstrong_min"])
        picks = [] if abstain else [i for s, i in scored if s >= P["proj_min"]][:10]
        sc = dcg(picks, boset)
        passed = sc >= 0.4
        tot_pts += 8 if passed else 0
        results[cid] = round(sc,3)
        if verbose:
            print(f"{cid} score={sc:.3f} {'PASS' if passed else 'fail'} picks={len(picks)} bo={len(bo)} gs={grow_share:.2f} wk={wk:.2f} nstrong={nstrong}")
    return tot_pts, results

if __name__ == "__main__":
    import itertools
    best = []
    for wcap, gcap, decay, wf, ws, pmin, gs, ns in itertools.product(
            [2.0, 2.5, 3.0, 1e9], [0.08, 0.12, 0.16], [0.97, 0.99, 1.0],
            [0.0, 2.0], [0.0, 0.5], [100000], [0.52], [1]):
        P = {"wcap":wcap, "gcap":gcap, "decay":decay, "wf":wf, "ws":ws,
             "proj_min":pmin, "gs_min":gs, "nstrong_min":ns}
        pts, res = run(P)
        best.append((pts, sum(res.values()), P, res))
    best.sort(key=lambda t: (t[0], t[1]), reverse=True)
    for pts, s, P, res in best[:8]:
        print(pts, round(s,3), P, res)
