import json, math, os
from eval2 import load

def feats(g):
    d = g["daily_visits"]
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    vals = [v for _, v in pos]
    svals = sorted(vals)
    med = svals[len(svals)//2]
    cap = 3.0*max(med,1)
    w = [(i, min(v, cap)) for i, v in pos]
    xs = [i for i,_ in w]; ys = [math.log(v) for _,v in w]
    mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
    den = sum((x-mx)**2 for x in xs)
    slope = sum((x-mx)*(y-my) for x,y in zip(xs,ys))/den if den else 0.0
    inter = my - slope*mx
    ss_tot = sum((y-my)**2 for y in ys)
    ss_res = sum((y-(inter+slope*x))**2 for x,y in zip(xs,ys))
    r2 = 1 - ss_res/max(ss_tot,1e-9) if ss_tot > 0 else 0.0
    return dict(npos=len(pos), slope=round(slope,3), r2=round(r2,2),
                fav=round(g["favorites"]/g["visits"],3), sess=g["avg_session_min"],
                age=g["days_since_release"], visits=g["visits"], d=d)

for cid in ["p01","p02","p07","p08"]:
    snap, ref = load(cid)
    bo = ref["breakouts"]; boset = set(bo)
    byid = {g["id"]: g for g in snap["games"]}
    print(f"== {cid} ==")
    print(" BREAKOUTS:")
    for b in bo:
        print("  ", b, feats(byid[b]), "final", ref["outcomes"][b])
    print(" TOP non-breakouts by proj (from inspect top12):")
    # recompute proj ranking quickly using eval2 score
    from eval2 import score_game
    P = {"wcap":3.0, "gcap":0.12, "decay":0.97, "wf":2.0, "ws":0.0,
         "proj_min":100000, "gs_min":0.52, "nstrong_min":1}
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    scored = sorted(((score_game(g, P), g["id"]) for g in elig), reverse=True)
    shown = 0
    for s, gid in scored:
        if gid in boset: continue
        print("  ", gid, "proj", round(s), feats(byid[gid]), "final", ref["outcomes"][gid])
        shown += 1
        if shown >= 5: break
