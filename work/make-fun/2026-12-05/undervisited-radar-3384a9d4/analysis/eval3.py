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

DATA = {}
for cid in [f"p{i:02d}" for i in range(1,13)]:
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    DATA[cid] = (snap, ref)

def game_feats(g, wcap):
    d = g["daily_visits"]
    n = len(d)
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    if not pos:
        return None
    vals = sorted(v for _, v in pos)
    med = vals[len(vals)//2]
    cap = wcap * max(med, 1)
    w = [(i, min(v, cap)) for i, v in pos]
    xs = [i for i, _ in w]
    ys = [math.log(v) for _, v in w]
    mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
    den = sum((x-mx)**2 for x in xs)
    slope = sum((x-mx)*(y-my) for x, y in zip(xs, ys))/den if den else 0.0
    inter = my - slope*mx
    # recent slope: last 4 positive days
    rw = w[-4:]
    rxs = [i for i, _ in rw]; rys = [math.log(v) for _, v in rw]
    rmx = sum(rxs)/len(rxs); rmy = sum(rys)/len(rys)
    rden = sum((x-rmx)**2 for x in rxs)
    rslope = sum((x-rmx)*(y-rmy) for x, y in zip(rxs, rys))/rden if rden else slope
    # recent level: median of last 3 winsorized
    lv = sorted(v for _, v in w[-3:])
    r = lv[len(lv)//2]
    return {"slope": slope, "rslope": rslope, "r": r, "npos": len(pos), "n": n,
            "visits": g["visits"], "fav": g["favorites"]/g["visits"] if g["visits"] else 0.0,
            "sess": g["avg_session_min"]}

def score_game(g, P):
    f = game_feats(g, P["wcap"])
    if f is None:
        return -1e18
    # shrink slope by amount of data: npos/(npos+k)
    sh = f["npos"] / (f["npos"] + P["shrink_k"])
    s = f["slope"] * sh
    # recent slope shrunk toward long slope when few recent points
    m = f["rslope"]
    # blend: effective growth = weighted mix, recent slope matters for fade detection
    geff = P["w_long"] * s + P["w_rec"] * m
    geff = min(max(geff, -0.06), P["gcap"])
    fav = f["fav"]; sess = f["sess"]
    stay = 1.0 + P["wf"]*(fav-0.05) + P["ws"]*(sess-14)/10.0
    stay = min(max(stay, 0.4), 1.8)
    tot = 0.0; rate = f["r"]
    for t in range(30):
        tot += rate
        rate *= (1 + geff*stay) * P["decay"]
    return f["visits"] + tot

def run(P, verbose=False):
    tot_pts = 0; results = {}
    for cid, (snap, ref) in DATA.items():
        bo = ref["breakouts"]; boset = set(bo)
        elig = [g for g in snap["games"] if g["visits"] < 25000]
        scored = sorted(((score_game(g, P), g["id"]) for g in elig), reverse=True)
        est = [g for g in snap["games"] if g["visits"] >= 25000]
        tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
        wk = sum(tot[-7:])/max(sum(tot[:7]), 1)
        grow_share = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
        nstrong = sum(1 for s, _ in scored if s >= P["proj_min"])
        abstain = (grow_share < P["gs_min"]) or (nstrong < P["nstrong_min"])
        picks = [] if abstain else [i for s, i in scored if s >= P["proj_min"]][:P["maxpicks"]]
        sc = dcg(picks, boset)
        passed = sc >= 0.4
        tot_pts += 8 if passed else 0
        results[cid] = round(sc, 3)
        if verbose:
            print(f"{cid} score={sc:.3f} {'PASS' if passed else 'fail'} picks={len(picks)} bo={len(bo)} gs={grow_share:.2f} wk={wk:.2f} nstrong={nstrong}")
    return tot_pts, results

if __name__ == "__main__":
    best = []
    for wcap, gcap, decay, wf, ws, shrink_k, w_long, w_rec, pmin in itertools.product(
            [3.0], [0.12], [0.97], [2.0], [0.0],
            [0.0, 3.0, 6.0], [1.0], [0.0, 0.5, 1.0], [100000]):
        P = {"wcap": wcap, "gcap": gcap, "decay": decay, "wf": wf, "ws": ws,
             "shrink_k": shrink_k, "w_long": w_long, "w_rec": w_rec,
             "proj_min": pmin, "gs_min": 0.52, "nstrong_min": 1, "maxpicks": 10}
        pts, res = run(P)
        best.append((pts, sum(res.values()), P, res))
    best.sort(key=lambda t: (t[0], t[1]), reverse=True)
    for pts, s, P, res in best[:10]:
        print(pts, round(s, 3), {k: P[k] for k in ("shrink_k", "w_rec", "wf", "ws")}, res)
