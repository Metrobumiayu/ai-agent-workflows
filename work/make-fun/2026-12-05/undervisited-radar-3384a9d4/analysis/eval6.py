import json, math, os, itertools
from eval4 import DATA, dcg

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
    r = math.exp(inter + slope*(n-1))
    # recent slope over last 4 positive days
    rw = w[-4:]
    rxs = [i for i, _ in rw]; rys = [math.log(v) for _, v in rw]
    rmx = sum(rxs)/len(rxs); rmy = sum(rys)/len(rys)
    rden = sum((x-rmx)**2 for x in rxs)
    rslope = sum((x-rmx)*(y-rmy) for x, y in zip(rxs, rys))/rden if rden else slope
    return {"slope": slope, "r": r, "npos": len(pos), "rslope": rslope,
            "visits": g["visits"], "fav": g["favorites"]/g["visits"] if g["visits"] else 0.0,
            "sess": g["avg_session_min"], "age": g["days_since_release"]}

def score_game(f, P):
    if f is None:
        return -1e18
    sh = f["npos"]/(f["npos"] + P["shrink_k"]) if P["shrink_k"] else 1.0
    s = f["slope"]*sh
    gr = min(max(s, -0.05), P["gcap"])
    if P["veto"] is not None and f["rslope"] < P["veto"] and f["npos"] >= 7:
        gr = min(gr, 0.0)
    fav = f["fav"]
    sess = min(f["sess"], 40.0)
    stay = 1.0 + P["wf"]*(fav-0.05) + P["ws"]*(sess-14)/10.0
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
        feats = [(game_feats(g, P["wcap"]), g["id"]) for g in elig]
        scored = sorted(((score_game(f, P), gid, f) for f, gid in feats), reverse=True)
        nstrong = sum(1 for s, _, _ in scored if s >= P["proj_min"])
        abstain = (gs < P["gs_min"]) or (nstrong < 1)
        picks = []
        if not abstain:
            quiet = gs < P["quiet_gs"]
            for s, gid, f in scored:
                if s < P["proj_min"]:
                    break
                if quiet and f["npos"] < P["quiet_npos"]:
                    continue
                picks.append(gid)
                if len(picks) >= 10:
                    break
        sc = dcg(picks, bo)
        tot_pts += 8 if sc >= 0.4 else 0
        res[cid] = round(sc, 3)
        if verbose:
            print(f"{cid} sc={sc:.3f} picks={len(picks)} bo={len(bo)} gs={gs:.2f}")
    return tot_pts, res

if __name__ == "__main__":
    base = {"wcap":3.0, "gcap":0.12, "decay":0.99, "wf":3.0, "ws":0.3,
            "shrink_k":3.0, "proj_min":120000, "gs_min":0.52,
            "quiet_npos":7, "quiet_gs":0.65, "veto":None}
    print("base:", run(base)[0], run(base)[1])
    for veto in [-0.05, -0.10, -0.15, -0.20]:
        P = dict(base, veto=veto)
        pts, res = run(P)
        print(f"veto={veto}: pts={pts} sum={round(sum(res.values()),3)} {res}")
    print("--- quiet rule robustness ---")
    for qn, qgs in itertools.product([5, 7, 10], [0.60, 0.65, 0.70, 0.75, 0.85]):
        P = dict(base, quiet_npos=qn, quiet_gs=qgs)
        pts, res = run(P)
        print(f"qn={qn} qgs={qgs}: pts={pts} sum={round(sum(res.values()),3)} worst={min(v for k,v in res.items() if k not in ('p10','p11','p12'))} {res}")
