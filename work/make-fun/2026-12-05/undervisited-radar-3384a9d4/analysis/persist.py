import json, math, os
K = "/home/hatch/workspace/make-fun/2026-12-05/undervisited-radar-3384a9d4/kit/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4-kit/examples/reference"

# For growers (slope>0.05, npos>=7), compare actual 30d total vs "growth continues" prediction.
# ratio ~1 => growth persisted; <<1 => growth stopped early.
rows = []
for cid in [f"p{i:02d}" for i in range(1,13)]:
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    bo = set(ref["breakouts"])
    for g in snap["games"]:
        if g["visits"] >= 25000: continue
        d = g["daily_visits"]
        pos = [(i, v) for i, v in enumerate(d) if v > 0]
        if len(pos) < 7: continue
        vals = sorted(v for _, v in pos)
        med = vals[len(vals)//2]
        cap = 3.0*max(med,1)
        w = [(i, min(v, cap)) for i, v in pos]
        xs = [i for i,_ in w]; ys = [math.log(v) for _,v in w]
        mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
        den = sum((x-mx)**2 for x in xs)
        slope = sum((x-mx)*(y-my) for x,y in zip(xs,ys))/den if den else 0.0
        if slope < 0.05: continue
        inter = my - slope*mx
        r = math.exp(inter + slope*13)
        # continued-growth 30d total
        tot = 0.0; rate = r
        for t in range(30):
            tot += rate; rate *= (1+min(slope,0.12))
        actual = ref["outcomes"][g["id"]] - g["visits"]
        ratio = actual/max(tot,1)
        fav = g["favorites"]/g["visits"] if g["visits"] else 0
        rows.append((cid, g["id"], g["id"] in bo, round(slope,3), round(r), round(tot),
                     actual, round(ratio,3), round(fav,3), g["avg_session_min"],
                     g["days_since_release"], len(pos)))

print(f"growers n={len(rows)}")
import statistics
for name, pred in [("bo", lambda r: r[2]), ("non-bo", lambda r: not r[2])]:
    sub = [r for r in rows if pred(r)]
    print(f"{name}: n={len(sub)} ratio mean={statistics.mean(r[7] for r in sub):.3f} median={statistics.median(r[7] for r in sub):.3f} fav={statistics.mean(r[8] for r in sub):.3f} sess={statistics.mean(r[9] for r in sub):.1f} age={statistics.mean(r[10] for r in sub):.0f} slope={statistics.mean(r[3] for r in sub):.3f}")
# persistence ratio vs fav buckets
for lo, hi in [(0,0.03),(0.03,0.05),(0.05,0.07),(0.07,0.09),(0.09,0.2)]:
    sub = [r for r in rows if lo <= r[8] < hi]
    if sub:
        print(f"fav [{lo},{hi}): n={len(sub)} bo_rate={sum(r[2] for r in sub)/len(sub):.2f} ratio_med={statistics.median(r[7] for r in sub):.3f}")
for lo, hi in [(0,8),(8,13),(13,18),(18,25),(25,40)]:
    sub = [r for r in rows if lo <= r[9] < hi]
    if sub:
        print(f"sess [{lo},{hi}): n={len(sub)} bo_rate={sum(r[2] for r in sub)/len(sub):.2f} ratio_med={statistics.median(r[7] for r in sub):.3f}")
for lo, hi in [(0,10),(10,20),(20,40),(40,100),(100,2000)]:
    sub = [r for r in rows if lo <= r[10] < hi]
    if sub:
        print(f"age [{lo},{hi}): n={len(sub)} bo_rate={sum(r[2] for r in sub)/len(sub):.2f} ratio_med={statistics.median(r[7] for r in sub):.3f}")
for lo, hi in [(0.05,0.1),(0.1,0.15),(0.15,0.2),(0.2,0.3),(0.3,1.0)]:
    sub = [r for r in rows if lo <= r[3] < hi]
    if sub:
        print(f"slope [{lo},{hi}): n={len(sub)} bo_rate={sum(r[2] for r in sub)/len(sub):.2f} ratio_med={statistics.median(r[7] for r in sub):.3f}")
# ratio distribution for non-breakout growers: how often does growth persist partially?
sub = [r for r in rows if not r[2]]
import collections
print("non-bo ratio deciles:", [round(statistics.quantiles([r[7] for r in sub], n=10)[i],2) for i in range(9)])
