# Dominator set coach

`dominator.py` is Will's 3-person Dominator set as a rule table: dump 45° back on the force side, upfield cutter slightly break side, give-and-go resets, a force-side strike after a negative dump, and a centering pass or super-negative throw out of a force-sideline trap. It is an offense playbook; on defense `full_game.dominator` plays the Scripted man defense. Run it like any coach: `--team0 Dominator`.

## Why the prototype lost

Measured with `dominator_diag.py` (Dominator vs Scripted, 40 games to 10, both orders, seeds 1700+).

| P = 0.1 | Prototype (bar 0.8) | Current |
|---|---|---|
| Games won vs Scripted | 0/40 | 39/40 |
| PPP | 0.19 | 0.72 |
| Throws per possession | 10.5 | 4.7 |
| Rows gained per throw | 0.56 | 1.96 |
| Drops / interceptions per possession | 0.36 / 0.46 | 0.20 / 0.09 |
| Forced throws at the hold limit | 0 | 58% of throws |

- Short under spam: confirmed. 90% of prototype throws were unders, each gaining 0.55 rows. A look was checked after one one-square step, so p ≥ 0.8 was cleared long before the cut arrived, and the coach never held.
- Forced throws: ruled out. The prototype never reached the hold limit.
- Turnovers: interceptions dominated (0.46 per possession), from throwing to receivers still beside their defenders.
- Catch bar, not read order: bar 0.95 alone gives 32/40; deep-first reads alone give 2/40.

## Current reads

Take the first look in `READ_ORDER` (deep, break slash, strike, upline, under, then the resets) with p ≥ 0.95 and at least 2 rows gained, or p ≥ 0.85 if it scores. Otherwise hold while receivers run the cut with the best p + 0.01 × rows at its destination. On the forced turn throw the look with the best p + 0.01 × rows gained. Varying bar (0.9–0.97), min gain (1–3) and the yards weight (0–0.04) moves PPP vs Scripted between 0.66 and 0.73; min gain 0 or yards weight 0 are the weakest. On fresh seeds (9000+) it wins 38/40 vs Scripted.

## Round robin

`full_game.py --pressure 0.1 --objective reach --samples 4`, 20 games to 10 per order, seeds 1700+, same setup as Table II (this setup reproduces Calculator vs Scripted at 37/40). `report_dominator.py outputs_dev/dom_rr` prints the table.
