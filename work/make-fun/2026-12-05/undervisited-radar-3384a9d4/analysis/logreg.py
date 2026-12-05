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

def feats(g, wk):
    d = g["daily_visits"]
    n = len(d)
    pos = [(i, v) for i, v in enumerate(d) if v > 0]
    if not pos:
        return [0.0]*10
    vals = sorted(v for _, v in pos)
    med = vals[len(vals)//2]
    cap = 3.0*max(med, 1)
    w = [(i, min(v, cap)) for i, v in pos]
    xs = [i for i, _ in w]; ys = [math.log(v) for _, v in w]
    mx = sum(xs)/len(xs); my = sum(ys)/len(ys)
    den = sum((x-mx)**2 for x in xs)
    slope = sum((x-mx)*(y-my) for x, y in zip(xs, ys))/den if den else 0.0
    inter = my - slope*mx
    ss_tot = sum((y-my)**2 for y in ys)
    ss_res = sum((y-(inter+slope*x))**2 for x, y in zip(xs, ys))
    r2 = 1 - ss_res/max(ss_tot, 1e-9) if ss_tot > 0 else 0.0
    rw = w[-4:]
    rxs = [i for i, _ in rw]; rys = [math.log(v) for _, v in rw]
    rmx = sum(rxs)/len(rxs); rmy = sum(rys)/len(rys)
    rden = sum((x-rmx)**2 for x in rxs)
    rslope = sum((x-rmx)*(y-rmy) for x, y in zip(rxs, rys))/rden if rden else slope
    r = math.exp(inter + slope*(n-1))
    need = (100000 - g["visits"])/30.0
    fav = g["favorites"]/g["visits"] if g["visits"] else 0.0
    return [
        max(-0.1, min(slope, 0.35)),                    # 0 slope
        math.log(max(r, 1)/max(need, 1)),                # 1 log coverage
        fav,                                             # 2 fav
        g["avg_session_min"],                            # 3 sess
        math.log(g["days_since_release"] + 1),            # 4 log age
        len(pos)/14.0,                                   # 5 npos frac
        r2,                                              # 6 r2
        max(-0.3, min(rslope, 0.35)),                    # 7 recent slope
        math.log(max(g["visits"], 1)),                    # 8 log visits
        wk,                                              # 9 grow_share (week)
    ]

CASES = {}
for cid in [f"p{i:02d}" for i in range(1, 13)]:
    snap = json.load(open(os.path.join(K, cid+".in")))
    ref = json.load(open(os.path.join(K, cid+".out")))
    bo = set(ref["breakouts"])
    elig = [g for g in snap["games"] if g["visits"] < 25000]
    est = [g for g in snap["games"] if g["visits"] >= 25000]
    tot = [sum(g["daily_visits"][i] for g in est) for i in range(14)]
    wk_g = sum(tot[-7:])/max(sum(tot[:7]), 1)
    gs = sum(1 for g in elig if sum(g["daily_visits"][-7:]) > sum(g["daily_visits"][:7]))/len(elig)
    X = [feats(g, gs) for g in elig]
    y = [1 if g["id"] in bo else 0 for g in elig]
    CASES[cid] = (X, y, [g["id"] for g in elig], bo, gs, wk_g)

def standardize(Xtr, Xte):
    m = len(Xtr[0])
    mu = [sum(r[j] for r in Xtr)/len(Xtr) for j in range(m)]
    sd = [math.sqrt(sum((r[j]-mu[j])**2 for r in Xtr)/len(Xtr)) or 1.0 for j in range(m)]
    def tr(X):
        return [[(r[j]-mu[j])/sd[j] for j in range(m)] for r in X]
    return tr(Xtr), tr(Xte), mu, sd

def train_logreg(X, y, lam, iters=400, lr=0.5):
    m = len(X[0])
    w = [0.0]*m; b = 0.0
    n = len(X)
    for it in range(iters):
        gw = [0.0]*m; gb = 0.0
        for xi, yi in zip(X, y):
            z = b + sum(wj*xj for wj, xj in zip(w, xi))
            p = 1/(1+math.exp(-max(-30, min(30, z))))
            e = p - yi
            for j in range(m):
                gw[j] += e*xi[j]
            gb += e
        for j in range(m):
            w[j] -= lr*(gw[j]/n + lam*w[j])
        b -= lr*gb/n
    return w, b

def predict(w, b, X):
    out = []
    for xi in X:
        z = b + sum(wj*xj for wj, xj in zip(w, xi))
        z = max(-30, min(30, z))
        out.append(1/(1+math.exp(-z)))
    return out

def evaluate(tau, lam, use_feats=None, abstain_gs=0.52, abstain_p=0.0, verbose=False):
    tot_pts = 0; res = {}
    cids = list(CASES.keys())
    for cid in cids:
        tr = [c for c in cids if c != cid]
        Xtr = [r for c in tr for r in CASES[c][0]]
        ytr = [v for c in tr for v in CASES[c][1]]
        Xte, yte, ids, bo, gs, wk_g = CASES[cid]
        if use_feats is not None:
            Xtr = [[r[j] for j in use_feats] for r in Xtr]
            Xte = [[r[j] for j in use_feats] for r in Xte]
        Xtr, Xte, mu, sd = standardize(Xtr, Xte)
        w, b = train_logreg(Xtr, ytr, lam)
        p = predict(w, b, Xte)
        order = sorted(range(len(ids)), key=lambda i: -p[i])
        picks = [ids[i] for i in order if p[i] >= tau][:10]
        if gs < abstain_gs or (picks and max(p) < abstain_p):
            picks = []
        sc = dcg(picks, bo)
        passed = sc >= 0.4
        tot_pts += 8 if passed else 0
        res[cid] = round(sc, 3)
        if verbose:
            print(f"{cid} sc={sc:.3f} {'PASS' if passed else 'fail'} picks={len(picks)} bo={len(bo)} gs={gs:.2f} maxp={max(p):.2f}")
    return tot_pts, res

if __name__ == "__main__":
    import itertools
    best = []
    for lam, tau, uf in itertools.product(
            [0.01, 0.1, 1.0], [0.05, 0.1, 0.15, 0.2],
            [None, [0,1,2,3,4,5,6,7,8], [0,1,2,3,4,7], [0,1,2,3,4]]):
        pts, res = evaluate(tau, lam, uf)
        best.append((pts, sum(res.values()), lam, tau, uf, res))
    best.sort(key=lambda t: (t[0], t[1]), reverse=True)
    for pts, s, lam, tau, uf, res in best[:10]:
        print(pts, round(s, 3), "lam", lam, "tau", tau, "feats", uf, res)
