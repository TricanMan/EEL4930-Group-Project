"""Dominator diagnostics: Dominator vs Scripted, both orders, with per-throw evidence.

Usage: .venv/bin/python dominator_diag.py --pressure 0.2 --n 40 --set bar=0.8 --set read_order=under,deep,...
Each --set overrides dominator.CONFIG (or READ_ORDER) in every worker. No LLM is used.
"""
import argparse, collections, concurrent.futures, json
import numpy as np
import full_game as f
import dominator as dom

def setup(overrides):
    for k, v in overrides.items():
        if k == 'read_order': dom.READ_ORDER[:] = v
        else: dom.CONFIG[k] = v

def play(args):
    i, pressure, target, overrides, seed = args
    setup(overrides)
    t0, t1 = ('Dominator', 'Scripted') if i % 2 == 0 else ('Scripted', 'Dominator')
    return f.game(t0, t1, seed + i, None, target=target, pressure=pressure, first=(i // 2) % 2)

def parse(pairs):
    out = {}
    for item in pairs:
        k, v = item.split('=', 1)
        out[k] = v.split(',') if k == 'read_order' else v if k == 'hold' else float(v)
    return out

def report(games):
    wins = sum(g['score'][g['teams'].index('Dominator')] > g['score'][1 - g['teams'].index('Dominator')] for g in games)
    poss = collections.defaultdict(list)
    for g in games:
        for p in g['possessions']: poss[g['teams'][p['team']]].append(p['outcome'])
    team = {k: dict(possessions=len(v), ppp=round(v.count('score') / len(v), 3),
                    drops=round(v.count('drop') / len(v), 3), interceptions=round(v.count('interception') / len(v), 3))
            for k, v in poss.items()}
    # Per-throw evidence, from the recorded history: read, forced flag, catch p, gain in rows, result.
    reads = collections.defaultdict(lambda: dict(n=0, caught=0, gain=0., p=0., drop=0, interception=0, forced=0, scores=0))
    decisions = collections.Counter(); throws = collections.defaultdict(lambda: dict(n=0, gain=0., caught=0))
    for g in games:
        for h in g['history']:
            if h['side'] != 0: continue
            name = h['coach']
            if name == 'Dominator': decisions['hold' if h['receiver'] is None else 'throw'] += 1
            if h['receiver'] is None: continue
            gain = h['receiver'][1] - h['thrower'][1]; ok = h['throw_result'] == 'caught'
            t = throws[name]; t['n'] += 1; t['gain'] += gain; t['caught'] += ok
            if name != 'Dominator': continue
            a = h['action_names']; key = a.get('read') or '?'
            r = reads[key]; r['n'] += 1; r['caught'] += ok; r['gain'] += gain; r['p'] += h['p']
            r['forced'] += bool(a.get('forced')); r['scores'] += ok and h['receiver'][1] >= 17
            if not ok: r[h['throw_result']] += 1
    total = sum(r['n'] for r in reads.values())
    mix = {k: dict(share=round(r['n'] / total, 3), n=r['n'], completion=round(r['caught'] / r['n'], 3), mean_p=round(r['p'] / r['n'], 3),
                   mean_gain_rows=round(r['gain'] / r['n'], 2), drops=r['drop'], interceptions=r['interception'], forced=r['forced'], scores=r['scores'])
           for k, r in sorted(reads.items(), key=lambda kv: -kv[1]['n'])}
    forced = sum(r['forced'] for r in reads.values())
    forced_fail = sum(1 for g in games for h in g['history'] if h['coach'] == 'Dominator' and h['side'] == 0
                      and h['action_names'].get('forced') and h['throw_result'] != 'caught')
    by_coach = {k: dict(throws=t['n'], completion=round(t['caught'] / t['n'], 3), mean_gain_rows=round(t['gain'] / t['n'], 2)) for k, t in throws.items()}
    return dict(games=len(games), dominator_wins=wins, offense=team, throws=by_coach,
                hold_share=round(decisions['hold'] / max(1, sum(decisions.values())), 3),
                forced_throws=dict(n=forced, share=round(forced / max(1, total), 3), failed=forced_fail), reads=mix)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--pressure', type=float, default=.2); p.add_argument('--n', type=int, default=40)
    p.add_argument('--target', type=int, default=10); p.add_argument('--jobs', type=int, default=8); p.add_argument("--seed", type=int, default=1700)
    p.add_argument('--set', action='append', default=[]); a = p.parse_args()
    overrides = parse(a.set)
    with concurrent.futures.ProcessPoolExecutor(a.jobs) as pool:
        games = list(pool.map(play, [(i, a.pressure, a.target, overrides, a.seed) for i in range(a.n)]))
    print(json.dumps(dict(pressure=a.pressure, overrides=overrides, **report(games)), indent=1))

if __name__ == '__main__': main()
