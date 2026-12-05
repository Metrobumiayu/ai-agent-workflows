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
    bo = set(ref["breakouts"])
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    est = [g for g in snap["games"] if g["visits"] >= 25000]
    tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
    wk_g = sum(tot[-7:])/max(sum(tot[:7]), 1)
    gs = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
    DATA[cid] = (snap, ref, bo, gs, wk_g)

def game_feats(g, wcap):
    d = g["daily_visits"]
    n = len(d)
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    if not pos:
        return None
    vals = sorted(v for _, v in pos)
    med = vals[len(vals)//2]
    cap = wcap*max(med, 1)
    w = [(i, min(v, cap)) for i, v in pos]
    xs = [i for i, _ in w]; ys = [math.log(v) for _, v in w]
    mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
    den = sum((x-mx)**2 for x in xs)
    slope = sum((x-mx)*(y-my) for x, y in zip(xs, ys))/den if den else 0.0
    inter = my - slope*mx
    ss_tot = sum((y-my)**2 for y in ys)
    ss_res = sum((y-(inter+slope*x))**2 for x, y in zip(xs, ys))
    r2 = 1 - ss_res/max(ss_tot, 1e-9) if ss_tot > 0 else 0.0
    r = math.exp(inter + slope*(n-1))
    return {"slope": slope, "r": r, "npos": len(pos), "r2": r2,
            "visits": g["visits"], "fav": g["favorites"]/g["visits"] if g["visits"] else 0.0,
            "sess": g["avg_session_min"], "age": g["days_since_release"]}

def score_game(f, P):
    if f is None:
        return -1e18
    sh = f["npos"]/(f["npos"] + P["shrink_k"]) if P["shrink_k"] else 1.0
    s = f["slope"]*sh
    gr = min(max(s, -0.05), P["gcap"])
    fav = f["fav"]
    sess = min(f["sess"], P["sess_cap"])
    stay = 1.0 + P["wf"]*(fav-0.05) + P["ws"]*(sess-14)/10.0
    # age factor on persistence: young/mid good, old bad
    age = f["age"]
    if age >= 100:
        af = P["age_old"]
    elif age >= 40:
        af = P["age_mid"]
    elif age >= 10:
        af = 1.0
    else:
        af = P["age_young"]
    stay *= af
    stay = min(max(stay, 0.3), 1.9)
    tot = 0.0; rate = f["r"]
    for t in range(30):
        tot += rate
        rate *= (1+gr*stay)*P["decay"]
    return f["visits"] + tot

def run(P, verbose=False):
    tot_pts = 0; res = {}
    for cid, (snap, ref, bo, gs, wk_g) in DATA.items():
        elig = [g for g in snap["games"] if g["visits"] < 25000]
        scored = sorted(((score_game(game_feats(g, P["wcap"]), P), g["id"]) for g in elig), reverse=True)
        nstrong = sum(1 for s, _ in scored if s >= P["proj_min"])
        abstain = (gs < P["gs_min"]) or (nstrong < 1)
        picks = [] if abstain else [i for s, i in scored if s >= P["proj_min"]][:10]
        sc = dcg(picks, bo)
        tot_pts += 8 if sc >= 0.4 else 0
        res[cid] = round(sc, 3)
        if verbose:
            print(f"{cid} sc={sc:.3f} picks={len(picks)} bo={len(bo)} gs={gs:.2f}")
    return tot_pts, res

if __name__ == "__main__":
    base = {"wcap":3.0, "gcap":0.12, "decay":0.97, "wf":2.0, "ws":0.0,
            "shrink_k":0.0, "sess_cap":40.0, "age_old":1.0, "age_mid":1.0,
            "age_young":1.0, "proj_min":100000, "gs_min":0.52}
    best = []
    for gcap, decay, wf, ws, shrink_k in itertools.product(
            [0.12, 0.16, 0.20], [0.97, 0.99], [1.0, 2.0, 3.0], [0.0, 0.3], [0.0, 3.0]):
        P = dict(base, gcap=gcap, decay=decay, wf=wf, ws=ws, shrink_k=shrink_k)
        pts, res = run(P)
        best.append((pts, sum(res.values()), P, res))
    best.sort(key=lambda t: (t[0], t[1]), reverse=True)
    for pts, s, P, res in best[:8]:
        print(pts, round(s,3), {k:P[k] for k in ("gcap","decay","wf","ws","shrink_k")}, res)
    # age-factor probe on the best
    print("--- age probe on best ---")
    P0 = best[0][2]
    for ao, am, ay, scap in [(0.5,0.7,0.9,22.0),(0.3,0.6,0.8,22.0),(0.5,0.7,1.0,25.0),(0.7,0.85,0.9,22.0)]:
        P = dict(P0, age_old=ao, age_mid=am, age_young=ay, sess_cap=scap)
        pts, res = run(P)
        print(pts, round(sum(res.values()),3), (ao,am,ay,scap), res)
