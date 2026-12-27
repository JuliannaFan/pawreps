"""Run five static policies on the same cross-fitted queue. No labels enter allocation."""
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csr_matrix, hstack, vstack, coo_matrix

SEED = 739


def ranked(scores, cap, pool):
    order = np.argsort(-scores, kind="stable")
    spent = np.minimum(cap[order].cumsum(), pool)
    out = np.zeros_like(cap)
    out[order] = np.diff(spent, prepend=0.)
    return out


def equal(cap, pool):
    # Raise the per-pet budget uniformly until either the pool or every gap is exhausted.
    lo, hi = 0., cap.max()
    for _ in range(60):
        mid = (lo+hi)/2
        if np.minimum(cap, mid).sum() > pool:
            hi = mid
        else:
            lo = mid
    return np.minimum(cap, lo)


def optimize(utility, gap, special, dog, shelter, pool):
    """Three declining marginal benefits. A spend variable allows constrained rollover."""
    n = len(gap)
    _, groups = np.unique(shelter, return_inverse=True)
    count = groups.max()+1
    # Shares use spend, not pool. The all-zero allocation is always feasible.
    rows = vstack([csr_matrix(-np.stack([special, dog, ~dog]).astype(float)),
                   coo_matrix((np.ones(n), (groups, np.arange(n))), shape=(count,n))])
    fractions = np.r_[.25, .20, .20, np.full(count, -.35)]
    A = hstack([rows, rows, rows, csr_matrix(fractions[:, None])], format="csr")
    limits = np.r_[np.minimum(gap, 1), np.clip(gap-1, 0, 4), np.maximum(0, gap-5), pool]
    objective = -np.r_[utility, .50*utility, .15*utility, 2.]
    equality = csr_matrix(np.r_[np.ones(3*n), -1.][None, :])
    sol = linprog(objective, A_ub=A, b_ub=np.zeros(len(fractions)),
                  A_eq=equality, b_eq=[0.], bounds=np.column_stack([np.zeros_like(limits), limits]),
                  method="highs")
    if not sol.success:
        raise RuntimeError(sol.message)
    x = sol.x[:-1].reshape(3, n).sum(axis=0)
    spent, tol = x.sum(), 1e-6
    assert x.min() >= -tol and np.all(x <= gap+tol) and spent <= pool+tol
    assert x[special].sum()+tol >= .25*spent
    assert min(x[dog].sum(), x[~dog].sum())+tol >= .2*spent
    assert np.bincount(groups, weights=x).max() <= .35*spent+tol
    return x


def backtest(df, oof):
    rng = np.random.default_rng(SEED)
    dog, special = (df.Type == 1).to_numpy(), (df.Health > 1).to_numpy()
    shelter, photos = df.RescuerID.to_numpy(), df.PhotoAmt.to_numpy()
    n = len(df)
    p100, p30 = oof[:, 4], oof[:, 3:].sum(axis=1)
    risk = .70*p100 + .30*p30
    days = np.sum(oof * [0., 4., 19., 65., 120.], axis=1)
    # Simulated current wait, care estimates and prior receipts. Same scenario across all arms.
    target = 20. + 2*days + 50*special
    raised = target * rng.uniform(0., .75, n)
    gap = target - raised
    waited = rng.integers(0, 100, n)
    underseen = .40/(1+photos) + .35*np.minimum(waited/100., 1.) + .25*gap/target
    random = rng.random(n)
    population = photos + rng.random(n)*.01
    report = []
    for pool in [1000, 10000]:
        plans = [("random", .65, ranked(random, gap, pool)),
                 ("popularity", .65, ranked(population, gap, pool)),
                 ("greedy-risk", .65, ranked(risk, gap, pool)),
                 ("equal-split", .65, equal(gap, pool))]
        for w in [.65, .40, .85]:
            utility = w*risk + (1-w)*underseen
            plans.append(("proposed", w, optimize(utility, gap, special, dog, shelter, pool)))
        long = (df.AdoptionSpeed == 4).to_numpy()  # outcome used only after allocation
        for policy, weight, x in plans:
            spent = x.sum()
            denom = max(1e-10, spent)
            gini = np.sum((2*np.arange(1,n+1)-n-1)*np.sort(x))/(n*denom)
            report.append(dict(policy=policy, pool=pool, weight=weight, spend=spent,
                rollover=max(0., pool-spent), longShare=x[long].sum()/denom,
                longCoverage=(x[long]>1e-8).mean(), longCoverageRM1=(x[long]>=1-1e-8).mean(),
                gini=max(0., gini), careDaysPerRM=np.sum(x*days/target)/denom,
                specialShare=x[special].sum()/denom, dogShare=x[dog].sum()/denom,
                maxRescuerShare=np.bincount(np.unique(shelter,return_inverse=True)[1],weights=x).max()/denom))
    return report
