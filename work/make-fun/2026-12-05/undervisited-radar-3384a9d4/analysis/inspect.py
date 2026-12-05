import json, math, os
import eval2
from eval2 import load, score_game, dcg

P = {"wcap":3.0, "gcap":0.12, "decay":0.97, "wf":2.0, "ws":0.0,
     "proj_min":100000, "gs_min":0.52, "nstrong_min":1}

for cid in [f"p{i:02d}" for i in range(1,13)]:
    snap, ref = load(cid)
    bo = ref["breakouts"]; boset = set(bo)
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    scored = sorted(((score_game(g, P), g["id"]) for g in elig), reverse=True)
    rank_of = {gid: i+1 for i, (s, gid) in enumerate(scored)}
    print(f"{cid} bo={len(bo)}")
    print(f"   breakout ranks: {sorted(rank_of[b] for b in bo)}")
    print(f"   breakout proj:  {[(b, round(score_game(next(g for g in elig if g['id']==b), P))) for b in bo]}")
    print(f"   top12: {[(gid, round(s)) for s, gid in scored[:12]]}")
