import json, math, os
K = "/home/hatch/workspace/make-fun/2026-12-05/undervisited-radar-3384a9d4/kit/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4-kit/examples/reference"

def dcg(picks, bo):
    w = [1/math.log2(i+2) for i in range(len(picks))]
    num = sum(wi for wi, p in zip(w, picks) if p in bo)
    m = max(len(picks), min(len(bo), 10))
    den = sum(1/math.log2(i+2) for i in range(m))
    if not bo:
        return 1.0 if not picks else 0.0
    return num/den if den else 0.0

def load(cid):
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    return snap, ref

for cid in [f"p{i:02d}" for i in range(1,13)]:
    snap, ref = load(cid)
    bo = set(ref["breakouts"])
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    def cov(g):
        d = g["daily_visits"]
        r3 = sum(d[-3:])/3
        need = (100000-g["visits"])/30.0
        return r3/need
    cs = sorted(((cov(g), g["id"] in bo, g["id"]) for g in elig), reverse=True)
    # how many of top10 by cov are breakouts
    top10 = cs[:10]
    hits = sum(1 for _, b, _ in top10 if b)
    # max cov among non-breakouts, min cov among breakouts
    bo_cov = [c for c, b, _ in cs if b]
    nb_cov = [c for c, b, _ in cs if not b]
    print(f"{cid} bo={len(bo)} top10cov_hits={hits} bo_cov range {min(bo_cov):.2f}-{max(bo_cov):.2f} | nb_cov top5 {[round(c,2) for c,_ ,_ in sorted([(c,b,i) for c,b,i in cs if not b], reverse=True)[:5]]}")
    print(f"     count cov>0.2: {sum(1 for c,_,_ in cs if c>0.2)}  >0.3: {sum(1 for c,_,_ in cs if c>0.3)}  >0.5: {sum(1 for c,_,_ in cs if c>0.5)}")
    # outcome-based: final visits of top cov picks
    out = ref["outcomes"]
    print(f"     top10 by cov: {[(i, round(c,2), out.get(i,0)) for c,_,i in top10]}")
