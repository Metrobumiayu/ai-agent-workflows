import json, math, os
from logreg import CASES, standardize, train_logreg, predict, dcg

def run_all():
    cids = list(CASES.keys())
    results = {}
    for lam, uf in [(0.1, None), (1.0, None), (0.1, [0,1,2,3,4,7]), (1.0, [0,1,2,3,4,7]),
                    (0.1, [0,1,2,3,4]), (0.3, [0,1,2,3,4,5,6,7,8])]:
        # train 12 folds, store probs
        fold_probs = {}
        for cid in cids:
            tr = [c for c in cids if c != cid]
            Xtr = [r for c in tr for r in CASES[c][0]]
            ytr = [v for c in tr for v in CASES[c][1]]
            Xte = CASES[cid][0]
            if uf is not None:
                Xtr = [[r[j] for j in uf] for r in Xtr]
                Xte = [[r[j] for j in uf] for r in Xte]
            Xtr, Xte, mu, sd = standardize(Xtr, Xte)
            w, b = train_logreg(Xtr, ytr, lam, iters=200, lr=0.5)
            fold_probs[cid] = predict(w, b, Xte)
        for tau in [0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3]:
            pts = 0; res = {}
            for cid in cids:
                ids = CASES[cid][2]; bo = CASES[cid][3]; gs = CASES[cid][4]
                p = fold_probs[cid]
                order = sorted(range(len(ids)), key=lambda i: -p[i])
                picks = [ids[i] for i in order if p[i] >= tau][:10]
                if gs < 0.52:
                    picks = []
                sc = dcg(picks, bo)
                pts += 8 if sc >= 0.4 else 0
                res[cid] = round(sc, 3)
            print(f"lam={lam} feats={uf} tau={tau} pts={pts} sum={round(sum(res.values()),3)} {res}", flush=True)
            results[(lam, str(uf), tau)] = (pts, sum(res.values()))

if __name__ == "__main__":
    run_all()
