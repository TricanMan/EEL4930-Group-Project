"""Dominator set: a 3-player give-and-go offense written as a rule table.

Offense attacks +y. The mark seals the holder's left (x-1), so the force
side is +x and the break side is -x. Offsets are (dx, dy) from the disc
holder in squares (5 yards each).
"""
import itertools, math

BREAK_LINE, MIDDLE, FORCE_LINE = 'break_line', 'middle', 'force_line'

def lane(holder):
    return BREAK_LINE if holder[0] <= 1 else FORCE_LINE if holder[0] >= 8 else MIDDLE

# Where the two receivers stand when nothing is happening.
SLOTS = {
    MIDDLE:     dict(dump=(2, -2),  upfield=(-1, 4)),
    BREAK_LINE: dict(dump=(2, -2),  upfield=(0, 4)),
    FORCE_LINE: dict(dump=(-1, -2), upfield=(-3, 4)),
}

# Named cuts per role: where the receiver is running to.
CUTS = {
    MIDDLE: dict(
        upfield=dict(under=(1, 2), deep=(-1, 8), break_slash=(-3, 2)),
        dump=dict(upline=(2, 1), swing=(-2, -2))),
    BREAK_LINE: dict(
        upfield=dict(under=(1, 2), deep=(0, 8)),
        dump=dict(upline=(2, 1))),
    FORCE_LINE: dict(
        upfield=dict(line=(0, 3)),
        dump=dict(center=(-3, 1), super_negative=(-1, -4))),
}

# The order the thrower scans the looks (Will's to set).
READ_ORDER = ['under', 'deep', 'break_slash', 'line', 'upline', 'swing', 'center', 'super_negative']

def spot(holder, offset):
    return [max(0, min(9, holder[0] + offset[0])), max(0, min(19, holder[1] + offset[1]))]

def assign_roles(o):
    """{receiver index: role}, whichever way fills the two slots with less running."""
    s = SLOTS[lane(o[0])]
    cost = lambda dump, up: math.dist(o[dump], spot(o[0], s['dump'])) + math.dist(o[up], spot(o[0], s['upfield']))
    return {1: 'dump', 2: 'upfield'} if cost(1, 2) <= cost(2, 1) else {1: 'upfield', 2: 'dump'}

def step(p, target, blocked):
    """One legal square from p toward target."""
    near = [spot(p, v) for v in itertools.product((-1, 0, 1), repeat=2)]
    return min((q for q in near if q == p or tuple(q) not in blocked), key=lambda q: (math.dist(q, target), q != p))

def looks(o, d, p_catch):
    """Every option this turn: the cut, who runs it, where they end up, and the catch odds."""
    out = []
    for r, role in assign_roles(o).items():
        blocked = {tuple(q) for q in o + d}
        for cut, offset in CUTS[lane(o[0])][role].items():
            square = step(o[r], spot(o[0], offset), blocked)
            moved = [q[:] for q in o]; moved[r] = square
            out.append(dict(cut=cut, role=role, r=r, square=square, p=p_catch(moved, d, r), scores=square[1] >= 17))
    return out

def read_priority(options, stall):
    """Sort the looks into the order the thrower checks them."""
    return sorted(options, key=lambda k: (not k['scores'], READ_ORDER.index(k['cut'])))

def decide(o, d, stall, max_hold, p_catch, bar=.8, hold='cut'):
    """Throw the first look that clears the bar; otherwise hold and keep cutting."""
    options = read_priority(looks(o, d, p_catch), stall)
    pick = next((k for k in options if k['p'] >= bar), None)
    if pick is None and stall == max_hold - 1:
        pick = max(options, key=lambda k: k['p'])
    x = [q[:] for q in o]; roles = assign_roles(o); intents = {}
    for r in (1, 2):
        blocked = {tuple(q) for q in x + d}
        if pick and pick['r'] == r:
            x[r], intents[r] = (pick['square'] if tuple(pick['square']) not in blocked or pick['square']==o[r] else o[r][:]), pick['cut']
        elif hold == 'cut':
            best = max((k for k in options if k['r'] == r), key=lambda k: k['p'])
            x[r], intents[r] = step(o[r], best['square'], blocked), best['cut']
        else:
            x[r], intents[r] = step(o[r], spot(o[0], SLOTS[lane(o[0])][roles[r]]), blocked), 'reset'
    info = dict(action=['hold', 'throw_B', 'throw_C'][pick['r'] if pick else 0], read=pick['cut'] if pick else None,
                lane=lane(o[0]), intents={'B': f"{roles[1]}:{intents[1]}", 'C': f"{roles[2]}:{intents[2]}"})
    return x, (pick['r'] if pick else 0), info
