import json, math, os, itertools
from eval4 import DATA, game_feats, dcg

def score_game(f, P):
    if f is None:
        return -1e18
    sh = f["npos"]/(f["npos"] + P["shrink_k"]) if P["shrink_k"] else 1.0
    s = f["slope"]*sh
    gr = min(max(s, -0.05), P["gcap"])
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
            print(f"{cid} sc={sc:.3f} picks={len(picks)} bo={len(bo)} gs={gs:.2f} picks={picks}")
    return tot_pts, res

if __name__ == "__main__":
    best = []
    for gcap, decay, wf, ws, pmin, qn, qgs in itertools.product(
            [0.12, 0.16], [0.97, 0.99], [2.0, 3.0], [0.0, 0.3],
            [100000, 120000], [0, 7], [0.65]):
        P = {"wcap":3.0, "gcap":gcap, "decay":decay, "wf":wf, "ws":ws,
             "shrink_k":3.0, "proj_min":pmin, "gs_min":0.52,
             "quiet_npos":qn, "quiet_gs":qgs}
        pts, res = run(P)
        breakout_scores = [v for k, v in res.items() if k not in ("p10","p11","p12")]
        worst = min(breakout_scores)
        near = sum(1 for v in breakout_scores if v >= 0.35)
        best.append((pts, sum(res.values()), worst, near, P, res))
    best.sort(key=lambda t: (t[0], t[3], t[1]), reverse=True)
    for pts, s, worst, near, P, res in best[:10]:
        print(f"pts={pts} sum={round(s,3)} worst={worst} near35={near} "
              f"gcap={P['gcap']} dec={P['decay']} wf={P['wf']} ws={P['ws']} pmin={P['proj_min']} qn={P['quiet_npos']} {res}")
