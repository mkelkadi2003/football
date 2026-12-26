"""Exercise motions for the Football DNA character. Needs only numpy.

Everything is authored in player space as (side, forward, up) in metres, where +side is the
player's left. build_player.py turns the solved joints into Blender bones, and check_motions.py
validates them without Blender.
"""
import math
import numpy as np

FPS = 30
THIGH, SHIN, ANKLE = 0.43, 0.42, 0.08
UPPER_ARM, FOREARM = 0.28, 0.25
HIP_W, SHOULDER_W = 0.095, 0.185
SPINE, CHEST, NECK = 0.20, 0.27, 0.065
FOOT = 0.15          # ankle to ball of the foot
BALL = 0.11
HIP_Z = 0.915        # standing pelvis height, knees soft
CONES = 4


def v(*a): return np.array(a, float)
def unit(a): return a / max(np.linalg.norm(a), 1e-9)
def smooth(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def lerp(a, b, t): return a + (b - a) * t
def bump(x): return math.sin(math.pi * x) ** 2 if 0 < x < 1 else 0.0


def rot(yaw=0, pitch=0, roll=0):
    """Degrees. +yaw turns left, +pitch leans forward, +roll leans to the player's left."""
    y, p, r = map(math.radians, (yaw, pitch, roll))
    cy, sy, cp, sp, cr, sr = math.cos(y), math.sin(y), math.cos(p), math.sin(p), math.cos(r), math.sin(r)
    # Handedness: side(+left) x forward = -up, so work with explicit basis columns.
    ry = np.array([[cy, sy, 0], [-sy, cy, 0], [0, 0, 1]])
    rp = np.array([[1, 0, 0], [0, cp, sp], [0, -sp, cp]])
    rr = np.array([[cr, 0, sr], [0, 1, 0], [-sr, 0, cr]])
    return ry @ rp @ rr


def keys(t, *points):
    """Monotone cubic through (time, value) pairs. Repeated values stay perfectly still."""
    ts = [p[0] for p in points]
    vs = [np.atleast_1d(np.array(p[1], float)) for p in points]
    if t <= ts[0]: out = vs[0]
    elif t >= ts[-1]: out = vs[-1]
    else:
        i = max(k for k in range(len(ts) - 1) if ts[k] <= t)
        def slope(k):
            if k in (0, len(ts) - 1): return np.zeros_like(vs[0])
            a = (vs[k] - vs[k - 1]) / (ts[k] - ts[k - 1]); b = (vs[k + 1] - vs[k]) / (ts[k + 1] - ts[k])
            same = a * b > 0
            return np.where(same, 2 * a * b / np.where(same, a + b, 1), 0)
        h = ts[i + 1] - ts[i]; s = (t - ts[i]) / h
        out = ((2*s**3 - 3*s**2 + 1) * vs[i] + (s**3 - 2*s**2 + s) * h * slope(i)
               + (-2*s**3 + 3*s**2) * vs[i + 1] + (s**3 - s**2) * h * slope(i + 1))
    return float(out[0]) if len(out) == 1 else out


class Pose:
    def __init__(self):
        self.hips = v(0, 0, HIP_Z); self.hrot = [0, 0, 0]       # yaw, pitch, roll
        self.bend = [0, 0, 0]                                   # spine relative to the hips
        self.head = [0, 0, 0]
        self.foot = {'L': v(.11, 0, ANKLE), 'R': v(-.11, 0, ANKLE)}
        self.toe = {'L': [8, 0], 'R': [-8, 0]}                  # yaw, pitch (toe down is +)
        self.knee = {'L': None, 'R': None}                      # bend direction override
        self.arm = {'L': (0, 12, 18), 'R': (0, 12, 18)}         # swing, out, elbow in degrees
        self.hand = {'L': None, 'R': None}                      # IK target override
        self.elbow = {'L': None, 'R': None}
        self.ball = None; self.spin = (0.0, 0.0); self.ball_scale = 1.0
        self.cones = [None] * CONES


def ik(root, target, a, b, pole):
    d = target - root; n = np.linalg.norm(d); reach = min(max(n, abs(a - b) + 1e-4), (a + b) * 0.9995)
    axis = unit(d); side = unit(pole - axis * np.dot(pole, axis))
    x = (a * a - b * b + reach * reach) / (2 * reach); h = math.sqrt(max(a * a - x * x, 0))
    return root + axis * x + side * h, root + axis * reach, side, n - (a + b)


def solve(p):
    """Joint positions plus a bend direction per limb, which fixes bone roll."""
    R = rot(*p.hrot); S = R @ rot(*[b / 2 for b in p.bend]); C = R @ rot(*p.bend); H = C @ rot(*p.head)
    j = {'hips': p.hips, 'R': R, 'S': S, 'C': C, 'H': H, 'over': {}}
    j['spine'] = p.hips + R @ v(0, 0, .08); j['chest'] = j['spine'] + S @ v(0, 0, SPINE)
    j['neck'] = j['chest'] + C @ v(0, 0, CHEST); j['head'] = j['neck'] + C @ v(0, .01, NECK)
    j['top'] = j['head'] + H @ v(0, 0, .22)
    for s, m in (('L', 1), ('R', -1)):
        hip = p.hips + R @ v(m * HIP_W, 0, -.02)
        fr = rot(p.toe[s][0], p.toe[s][1])
        pole = p.knee[s] if p.knee[s] is not None else unit(R @ v(0, 1, 0)) + .6 * (rot(p.toe[s][0]) @ v(0, 1, 0))
        knee, ankle, kd, over = ik(hip, p.foot[s], THIGH, SHIN, pole)
        j['over'][s] = over
        j.update({f'hip{s}': hip, f'knee{s}': knee, f'ankle{s}': ankle, f'kdir{s}': kd,
                  f'toe{s}': ankle + fr @ v(0, FOOT, -ANKLE * .6), f'fup{s}': fr @ v(0, 0, 1)})
        sh = j['chest'] + C @ v(m * SHOULDER_W, 0, CHEST * .80)
        if p.hand[s] is not None:
            pole = p.elbow[s] if p.elbow[s] is not None else C @ v(m * .5, -1, -.3)
            el, wr, ed, _ = ik(sh, p.hand[s], UPPER_ARM, FOREARM, pole)
        else:
            sw, out, fl = map(math.radians, p.arm[s])
            u = v(m * math.sin(out), math.cos(out) * math.sin(sw), -math.cos(out) * math.cos(sw))
            f = v(0, math.cos(sw), math.sin(sw)) if abs(out) < 1.2 else v(0, 1, 0)   # flexion side
            f = unit(f - u * np.dot(f, u))
            el = sh + C @ u * UPPER_ARM; wr = el + C @ unit(u * math.cos(fl) + f * math.sin(fl)) * FOREARM
            ed = -(C @ f)
        j.update({f'sh{s}': sh, f'el{s}': el, f'wr{s}': wr, f'edir{s}': ed})
    return j


def reach_for(p, j, s, target, pole, k):
    """Blend a hand from its relaxed position in `j` to a target."""
    g = smooth(k); p.hand[s] = lerp(j[f'wr{s}'], target, g); p.elbow[s] = unit(lerp(j[f'edir{s}'], unit(pole), g))


def mirror(p):
    q = Pose(); f = v(-1, 1, 1); o = {'L': 'R', 'R': 'L'}; flip = lambda a: None if a is None else a * f
    q.hips = p.hips * f
    for name in ('hrot', 'bend', 'head'):
        y, pi, r = getattr(p, name); setattr(q, name, [-y, pi, -r])
    for s in 'LR':
        q.foot[s] = flip(p.foot[o[s]]); q.toe[s] = [-p.toe[o[s]][0], p.toe[o[s]][1]]
        q.knee[s] = flip(p.knee[o[s]]); q.arm[s] = p.arm[o[s]]
        q.hand[s] = flip(p.hand[o[s]]); q.elbow[s] = flip(p.elbow[o[s]])
    q.ball = flip(p.ball); q.spin = (p.spin[0], -p.spin[1]); q.ball_scale = p.ball_scale
    q.cones = [flip(c) for c in p.cones]
    return q


def turn(p, yaw):
    M = rot(yaw); go = lambda a: None if a is None else M @ a
    p.hips = go(p.hips); p.hrot = [p.hrot[0] + yaw, *p.hrot[1:]]
    for s in 'LR':
        p.foot[s] = go(p.foot[s]); p.toe[s] = [p.toe[s][0] + yaw, p.toe[s][1]]
        p.knee[s] = go(p.knee[s]); p.hand[s] = go(p.hand[s])
    p.ball = go(p.ball); a = math.radians(yaw)
    p.spin = (p.spin[0] * math.cos(a), p.spin[0] * math.sin(a))
    return p


def alternate(fn):
    """First half as authored, second half mirrored."""
    return lambda t: fn(t * 2) if t < .5 else mirror(fn(t * 2 - 1))


def swing_arms(p, amount, elbow, phase):
    a = math.sin(phase)
    p.arm['L'] = (-amount * a, 10, elbow); p.arm['R'] = (amount * a, 10, elbow)


# --- Locomotion ------------------------------------------------------------------------------

def gait(t, cycles, reach, stance, lift, bounce, arms, elbow, lean, path=lambda t: 0.0, width=.09):
    """Treadmill gait. Feet are planted while grounded, also sideways along `path`."""
    p = Pose(); c = t * cycles; x = path(t)
    p.hips = v(x, 0, HIP_Z - .03 + bounce * math.cos(4 * math.pi * (c - stance / 2) + (math.pi if stance < .5 else 0)))
    p.hrot = [0, lean, 0]
    for s, off, m in (('L', 0, 1), ('R', .5, -1)):
        k = math.floor(c + off); f = c + off - k
        land = lambda n: path((n - off + stance / 2) / cycles) + m * width
        if f < stance:
            q = f / stance; y = lerp(reach, -reach, q); z = 0; x0 = land(k)
            pitch = lerp(-12, 0, smooth(q * 4)) if q < .25 else 32 * smooth((q - .6) / .4)
        else:
            q = (f - stance) / (1 - stance); y = lerp(-reach, reach, smooth(q)); z = lift * math.sin(math.pi * q) ** 1.2
            x0 = lerp(land(k), land(k + 1), smooth(q)); pitch = keys(q, (0, 32), (.35, 45), (1, -12))
        heel = FOOT * math.sin(math.radians(max(pitch, 0))) if f < stance or z < .15 else 0
        p.foot[s] = v(x0, y, ANKLE + max(z, heel)); p.toe[s] = [m * 5, pitch]
    swing_arms(p, arms, elbow, 2 * math.pi * (c - stance / 2 + .25))
    p.bend = [6 * math.sin(2 * math.pi * (c - stance / 2 + .25)) * arms / 30, 0, 0]
    return p


def carry(p, t, cycles, distance, path=lambda t: 0.0, ahead=.50):
    """Ball pushed ahead once per stride, rolling with the ground."""
    turns = max(1, round(distance / (2 * math.pi * BALL)))
    p.ball = v(path(t + .04), ahead + .07 * math.sin(4 * math.pi * t * cycles - 1.0), BALL)
    p.spin = (2 * math.pi * turns * t, 0.0); p.head = [0, 14, 0]
    return p


def run(t): return gait(t, 2, .30, .38, .27, .03, 38, 85, 8)
def walk(t): return gait(t, 2, .27, .60, .07, .012, 20, 18, 1)
def dribble(t): return carry(gait(t, 3, .24, .45, .16, .02, 26, 65, 8), t, 3, 3.2)

WEAVE_D = 1.5
def _weave(t, cones):
    path = lambda u: .36 * math.cos(2 * math.pi * u)
    p = gait(t, 3, .25, .50, .15, .012, 22, 65, 10, path)
    side = -math.sin(2 * math.pi * t)
    p.hrot = [side * 24, 10, side * 7]
    for s in 'LR': p.toe[s][0] += side * 24
    carry(p, t, 3, 3.0, path, .46)
    if cones:
        for i in range(CONES):
            y = (i * WEAVE_D - t * 2 * WEAVE_D) % (CONES * WEAVE_D) - WEAVE_D
            p.cones[i] = v(0, y, min(1, max(0, (y + WEAVE_D) * 4), max(0, (CONES * WEAVE_D - WEAVE_D - y) * 4)))
    return p
def zigzag(t): return _weave(t, False)
def cone_weave(t): return _weave(t, True)


def high_knees(t):
    p = Pose(); c = t * 4
    p.hips = v(0, 0, HIP_Z + .012 * math.cos(4 * math.pi * c)); p.hrot = [0, 3, 0]
    for s, off, m in (('L', 0, 1), ('R', .5, -1)):
        u = bump(((c + off) % 1) / .62); p.foot[s] = v(m * .10, .22 * u, ANKLE + .42 * u); p.toe[s] = [m * 4, 18 * u]
    swing_arms(p, 42, 90, 2 * math.pi * (c + .06))
    p.arm = {k: (a[0] + 8, a[1], a[2]) for k, a in p.arm.items()}
    return p


def side_shuffle(t):
    def half(u):
        p = Pose(); steps = 3; a = u * steps; k = min(int(a), steps - 1); f = a - k; d = .36
        x0 = -.54 + k * d
        # The leading (left) foot opens, then the trailing foot closes.
        lead = x0 + .17 + d * smooth(f / .55); trail = x0 - .17 + d * smooth((f - .45) / .55)
        p.foot = {'L': v(lead, 0, ANKLE + .06 * bump(f / .55)), 'R': v(trail, 0, ANKLE + .06 * bump((f - .45) / .55))}
        p.hips = v((lead + trail) / 2, -.06, HIP_Z - .13 + .02 * math.cos(2 * math.pi * f)); p.hrot = [0, 20, 0]
        p.head = [0, -14, 0]; p.arm = {'L': (28, 26, 70), 'R': (28, 26, 70)}
        return p
    return alternate(half)(t)


# --- Ball work -------------------------------------------------------------------------------

def toe_taps(t):
    p = Pose(); c = t * 3; p.ball = v(0, .36, BALL)
    p.hips = v(0, .02, HIP_Z - .02 + .02 * abs(math.sin(2 * math.pi * c))); p.hrot = [0, 6, 0]; p.head = [0, 18, 0]
    for s, off, m in (('L', 0, 1), ('R', .5, -1)):
        u = bump(((c + off) % 1) / .52); h = min(1, u * 1.35)
        p.foot[s] = v(m * lerp(.12, .05, u), .24 * u, ANKLE + .235 * h); p.toe[s] = [m * 5, 6 * u]
    swing_arms(p, 22, 60, 2 * math.pi * (c + .02))
    return p


def inside_touches(t):
    p = Pose(); c = t * 3; a = math.cos(2 * math.pi * c)          # +1: ball at the left foot
    p.ball = v(.075 * a, .10, BALL); p.spin = (0, .075 * a / BALL)
    p.hips = v(-.03 * a, 0, HIP_Z - .07); p.hrot = [0, 10, -2 * a]; p.head = [0, 22, 0]
    for s, m in (('L', 1), ('R', -1)):
        near = max(0, m * a)
        p.foot[s] = v(m * .235, .02, ANKLE + .035 * max(0, -m * a) ** 2)
        p.foot[s][0] -= m * .015 * near; p.toe[s] = [m * 16, 0]
    p.arm = {'L': (14, 24, 55), 'R': (14, 24, 55)}
    return p


def sole_roll(t):
    def half(u):                                                  # right sole takes the ball to the left
        p = Pose(); x = keys(u, (0, -.17), (.12, -.17), (.62, .17), (1, .17))
        p.ball = v(x, .30, BALL); p.spin = (0, x / BALL)
        lift = keys(u, (0, 0), (.12, 1), (.60, 1), (.80, 0), (1, 0))
        fx = keys(u, (0, -.13), (.12, -.17), (.60, .07), (.80, -.13), (1, -.13))
        p.foot['R'] = v(fx, .19 * lift, ANKLE + .225 * lift); p.toe['R'] = [-4, 5 * lift]
        p.foot['L'] = v(.13, 0, ANKLE)
        p.hips = v(keys(u, (0, 0), (.3, .07), (.6, .05), (1, 0)), 0, HIP_Z - .035); p.hrot = [0, 8, 0]; p.head = [0, 20, 0]
        p.arm = {'L': (8, 30, 35), 'R': (8, 30, 35)}
        return p
    return alternate(half)(t)


def juggle(t):
    def half(u):                                                  # contact at u=0 with the right foot
        p = Pose(); flight = .55; z0 = .50
        p.ball = v(lerp(-.09, .09, u), .40, z0 + .5 * 9.81 * flight ** 2 * u * (1 - u)); p.spin = (-2 * math.pi * u, 0)
        kick = keys(u, (0, 1), (.4, 0), (1, 0)); nxt = keys(u, (0, 0), (.6, 0), (1, 1))
        for s, k, m in (('R', kick, -1), ('L', nxt, 1)):
            p.foot[s] = v(m * lerp(.11, .09, k), .27 * k, ANKLE + .245 * k); p.toe[s] = [m * 5, 6 * k]
        p.hips = v(.04 * (kick - nxt), -.02, HIP_Z - .02); p.hrot = [0, 3, 0]; p.head = [0, 14, 0]
        p.arm = {'L': (10, 34, 45), 'R': (10, 34, 45)}
        return p
    return alternate(half)(t)


def _strike(t, hit, kind):
    """Right-footed contact at time `hit`. `kind` is 'inside' or 'laces'."""
    p = Pose(); laces = kind == 'laces'; back = -.75 if laces else -.45
    a, b = hit - .20, hit - .10
    end = 1.0 if laces else .8
    out = -8 if laces else -72
    p.foot['L'] = keys(t, (0, (.10, back, ANKLE)), (a - .10, (.10, back, ANKLE)), (lerp(a - .1, b, .5), (.12, back / 2, ANKLE + .09)),
                       (b, (.13, .0, ANKLE)), (.72, (.13, .0, ANKLE)), (.80, (.12, back / 2, ANKLE + .06)), (.88, (.10, back, ANKLE)), (1, (.10, back, ANKLE)))
    wind = (-.13, -.42, .42) if laces else (-.15, -.30, .22)
    follow = (.02, .62, .55) if laces else (-.08, .42, .24)
    p.foot['R'] = keys(t, (0, (-.10, back, ANKLE)), (a, (-.10, back, ANKLE)), (hit - .07, wind), (hit, (-.10, .02, ANKLE + (.075 if laces else .02))),
                       (hit + .08, follow), (hit + .20, (-.12, .12, ANKLE)), (.80, (-.12, .12, ANKLE)), (.90, (-.11, back / 2, ANKLE + .06)), (.97, (-.10, back, ANKLE)), (1, (-.10, back, ANKLE)))
    p.toe['R'] = list(keys(t, (0, (-8, 0)), (a, (-8, 10)), (hit - .07, (out * .6, 55 if laces else 20)), (hit, (out, 38 if laces else 0)),
                           (hit + .08, (out, 25 if laces else -4)), (hit + .20, (-8, 0)), (1, (-8, 0))))
    y = keys(t, (0, back), (a - .08, back), (hit, -.05 if laces else -.04), (hit + .14, .04), (.74, .05), (.93, back), (1, back))
    p.hips = v(keys(t, (0, 0), (a, .0), (hit, .07), (hit + .2, 0), (1, 0)), y, keys(t, (0, HIP_Z - .02), (b, HIP_Z - .07), (hit + .08, HIP_Z - .035), (hit + .2, HIP_Z - .03), (1, HIP_Z - .02)))
    p.hrot = [keys(t, (0, 0), (hit - .07, -24 if laces else -14), (hit + .06, 14 if laces else 0), (hit + .22, 0), (1, 0)),
              keys(t, (0, 4), (hit - .07, -2), (hit + .04, 12 if laces else 9), (hit + .22, 4), (1, 4)), keys(t, (0, 0), (hit, 6 if laces else 3), (hit + .2, 0), (1, 0))]
    p.bend = [-p.hrot[0] * .8, 4, 0]
    p.head = [0, keys(t, (0, 10), (hit, 22), (hit + .12, 0), (.8, 0), (1, 10)), 0]
    e = keys(t, (0, 0), (hit - .07, 1), (hit + .08, -.6), (hit + .25, 0), (1, 0)) * end
    p.arm = {'L': (40 * e, 22 + 34 * abs(e), 35), 'R': (-38 * e, 18 + 14 * abs(e), 40)}
    return p


def _ball_line(p, y, turns_from=0.0):
    p.ball = v(-.11, y, BALL); p.spin = ((y - turns_from) / BALL, 0.0)


def pass_(t):
    hit = .34; p = _strike(t, hit, 'inside')
    y = .20 if t < hit else .20 + 5.0 * (1 - (1 - min((t - hit) / .42, 1)) ** 1.6)
    if t > .86: y = .20
    _ball_line(p, y, .20)
    p.ball_scale = keys(t, (0, 1), (.70, 1), (.78, 0), (.87, 0), (.95, 1), (1, 1))
    return p


def wall_pass(t):
    hit = .28; p = _strike(t, hit, 'inside')
    if t < hit: y = .20
    elif t < .55: y = lerp(.20, 3.4, (t - hit) / (.55 - hit))
    else: y = lerp(3.4, .20, min((t - .55) / .29, 1) ** .85)
    _ball_line(p, y, .20)
    # Wait on the spot and cushion the return instead of resetting to the run-up first.
    trap = bump((t - .74) / .20)
    if trap > 0:
        p.foot['R'] = p.foot['R'] + v(0, .10, .035) * trap; p.toe['R'][0] -= 60 * trap
    p.head[1] = keys(t, (0, 14), (hit, 22), (.42, 0), (.62, 0), (.84, 20), (1, 14))
    return p


def shot(t):
    hit = .36; p = _strike(t, hit, 'laces')
    s = max(0, min((t - hit) / .26, 1)); _ball_line(p, .20 + 7.5 * s, .20)
    p.ball[2] = BALL + 1.5 * math.sin(math.pi * .5 * s) * (1 if s > 0 else 0)
    if t > .8: _ball_line(p, .20, .20)
    p.ball_scale = keys(t, (0, 1), (.52, 1), (.60, 0), (.86, 0), (.94, 1), (1, 1))
    return p


def touch_shot(t):
    hit = .50; p = _strike(t, hit, 'laces'); start = -.42
    # Small push with the right foot, then the run-up into the strike.
    push = bump((t - .02) / .20); p.foot['R'] = p.foot['R'] + v(0, .22, .05) * push; p.toe['R'][1] += 10 * push
    s = max(0, min((t - hit) / .24, 1))
    y = keys(t, (0, start), (.11, start), (.38, .20), (1, .20)) if t < hit else .20 + 7.5 * s
    _ball_line(p, y, start)
    if t >= hit: p.ball[2] = BALL + 1.4 * math.sin(math.pi * .5 * s)
    if t > .82: _ball_line(p, start, start)
    p.ball_scale = keys(t, (0, 1), (.64, 1), (.72, 0), (.88, 0), (.95, 1), (1, 1))
    return p


def step_over(t):
    def half(u):                                                  # right foot goes around the ball
        p = Pose(); p.ball = v(0, .36, BALL)
        p.foot['R'] = keys(u, (0, (-.13, 0, ANKLE)), (.08, (-.13, 0, ANKLE)), (.22, (.07, .20, .20)), (.34, (.02, .52, .33)), (.46, (-.27, .44, .20)),
                           (.58, (-.34, .12, ANKLE)), (.76, (-.34, .12, ANKLE)), (.87, (-.22, .05, .15)), (.96, (-.13, 0, ANKLE)), (1, (-.13, 0, ANKLE)))
        p.foot['L'] = v(.13, 0, ANKLE); p.toe['R'] = [keys(u, (0, -8), (.3, 10), (.58, -20), (.76, -20), (1, -8)), keys(u, (0, 0), (.3, 18), (.58, 0), (1, 0))]
        x = keys(u, (0, 0), (.25, .08), (.60, -.13), (.74, -.13), (1, 0))
        p.hips = v(x, 0, HIP_Z - keys(u, (0, .04), (.3, .05), (.62, .11), (.76, .10), (1, .04)))
        p.hrot = [0, 9, x * -40]; p.bend = [0, 3, x * -60]; p.head = [0, 14, 0]
        p.arm = {'L': (10 - x * 120, 28, 45), 'R': (10 + x * 120, 28, 45)}
        return p
    return alternate(half)(t)


def drag_back(t):
    def half(u):                                                  # ends as the start turned by 180 degrees
        p = Pose(); w = keys(u, (0, 0), (.42, 0), (.86, 180), (1, 180))
        bx, by = keys(u, (0, (-.11, .36)), (.20, (-.11, .36)), (.50, (-.11, -.05)), (.72, (.09, -.36)), (1, (.11, -.36)))
        p.ball = v(bx, by, BALL); p.spin = ((by - .36) / .72 * 2 * math.pi, 0)
        p.foot['R'] = keys(u, (0, (-.13, 0, ANKLE)), (.06, (-.13, 0, ANKLE)), (.20, (-.11, .25, ANKLE + .225)), (.50, (-.11, -.13, ANKLE + .22)),
                           (.68, (.04, -.12, .17)), (.82, (.13, 0, ANKLE)), (1, (.13, 0, ANKLE)))
        p.foot['L'] = keys(u, (0, (.13, 0, ANKLE)), (.66, (.13, 0, ANKLE)), (.80, (0, .15, .16)), (.94, (-.13, 0, ANKLE)), (1, (-.13, 0, ANKLE)))
        p.toe['R'] = [-8 - keys(u, (0, 0), (.50, 0), (.82, 180), (1, 180)) * -1, 0]
        p.toe['L'] = [8 + keys(u, (0, 0), (.48, 0), (.66, 70), (.94, 180), (1, 180)), 0]
        p.hrot = [w, 9, 0]; p.head = [keys(u, (0, 0), (.35, 0), (.6, 30), (1, 0)), 14, 0]
        p.hips = v(keys(u, (0, 0), (.2, .05), (.5, .05), (.75, 0), (1, 0)), 0, HIP_Z - keys(u, (0, .03), (.4, .07), (.7, .06), (1, .03)))
        p.arm = {'L': (15, 32, 50), 'R': (-5, 32, 50)}
        return p
    return half(t * 2) if t < .5 else turn(half(t * 2 - 1), 180)


# --- Strength and balance --------------------------------------------------------------------

def squat(t):
    d = keys(t, (0, 0), (.42, 1), (.54, 1), (.92, 0), (1, 0)); p = Pose()
    for s, m in (('L', 1), ('R', -1)): p.foot[s] = v(m * .17, 0, ANKLE); p.toe[s] = [m * 16, 0]
    p.hips = v(0, -.24 * d, HIP_Z - .015 - .40 * d); p.hrot = [0, 32 * d, 0]; p.bend = [0, 6 * d, 0]; p.head = [0, -28 * d, 0]
    p.arm = {s: (lerp(4, 108, d), 8, lerp(15, 6, d)) for s in 'LR'}
    return p


def lunge(t):
    def half(u):
        p = Pose(); d = keys(u, (0, 0), (.24, .35), (.46, 1), (.56, 1), (.80, .3), (1, 0))
        y = keys(u, (0, 0), (.05, 0), (.26, .72), (.74, .72), (.95, 0), (1, 0)); air = .09 * (bump((u - .05) / .21) + bump((u - .74) / .21))
        p.foot['R'] = v(-.10, y, ANKLE + air); heel = keys(u, (0, 0), (.16, 10), (.46, 52), (.56, 52), (.86, 8), (1, 0))
        p.foot['L'] = v(.10, FOOT * (1 - math.cos(math.radians(heel))), ANKLE + FOOT * math.sin(math.radians(heel))); p.toe['L'] = [3, heel]; p.toe['R'] = [-3, 0]
        p.hips = v(0, keys(u, (0, 0), (.05, 0), (.30, .29), (.46, .33), (.56, .33), (.70, .29), (1, 0)), HIP_Z - .015 - .40 * d)
        p.hrot = [0, 4 * d, 0]; p.arm = {'L': (28 * d, 14, 18 + 60 * d), 'R': (-24 * d, 14, 18 + 50 * d)}
        return p
    return alternate(half)(t)


def plank(t):
    p = Pose(); b = .006 * math.sin(2 * math.pi * 2 * t)
    p.hips = v(0, 0, .335 + b); p.hrot = [0, 86, 0]; p.head = [0, -8, 0]
    for s, m in (('L', 1), ('R', -1)):
        p.foot[s] = v(m * .09, -.84, .165); p.toe[s] = [0, 78]; p.knee[s] = v(0, .1, -1)
        p.hand[s] = v(m * .13, .74, .045); p.elbow[s] = v(m * .15, -.25, -1)
    return p


def balance(t):
    def half(u):
        p = Pose(); k = keys(u, (0, 0), (.18, 1), (.82, 1), (1, 0)); w = math.sin(2 * math.pi * 3 * u) * k
        p.foot['R'] = v(-.11, .30 * k, ANKLE + .40 * k); p.toe['R'] = [-6, 14 * k]; p.foot['L'] = v(lerp(.11, .07, k), 0, ANKLE)
        p.hips = v(.035 * k + .006 * w, 0, HIP_Z - .015); p.hrot = [0, 2, 1.5 * w]
        p.arm = {'L': (6, 12 + (62 + 5 * w) * k, 14), 'R': (6, 12 + (62 - 5 * w) * k, 14)}
        return p
    return alternate(half)(t)


def bridge(t):
    d = keys(t, (0, 0), (.36, 1), (.58, 1), (.94, 0), (1, 0)); p = Pose(); h = lerp(.115, .36, d); L = .47; back = .10
    a = math.asin(min(.95, (h - back) / L)); p.hips = v(0, -.30 + L * math.cos(a), h); p.hrot = [0, -90 - math.degrees(a), 0]
    p.head = [0, math.degrees(a) * .8 + 4, 0]
    for s, m in (('L', 1), ('R', -1)):
        p.foot[s] = v(m * .12, .56, ANKLE); p.toe[s] = [m * 5, 0]; p.knee[s] = v(0, .3, 1)
        p.hand[s] = v(m * .32, .02, .05); p.elbow[s] = v(m * 1, 0, .2)
    return p


def calf_raise(t):
    d = keys(t, (0, 0), (.32, 1), (.50, 1), (.90, 0), (1, 0)); p = Pose(); a = math.radians(40 * d); up = FOOT * math.sin(a)
    for s, m in (('L', 1), ('R', -1)): p.foot[s] = v(m * .10, FOOT * (1 - math.cos(a)), ANKLE + up); p.toe[s] = [m * 5, 40 * d]
    p.hips = v(0, .045 * d, HIP_Z + up * .97); p.arm = {s: (6, 14 + 10 * d, 20) for s in 'LR'}
    return p


def jump_land(t):
    p = Pose(); T = 2.4; t0, air = .25, .185; h = 9.81 * (air * T) ** 2 / 8
    z = 4 * h * (f := (t - t0) / air) * (1 - f) if t0 < t < t0 + air else 0
    crouch = keys(t, (0, 0), (.15, 1), (t0, -.12), (t0 + air, -.03), (t0 + air + .09, 1), (.74, 1), (.95, 0), (1, 0))
    tip = keys(t, (.17, 0), (t0, 34), (t0 + air / 2, 40), (t0 + air, 24), (t0 + air + .03, 0), (1, 0)); up = FOOT * math.sin(math.radians(tip))
    for s, m in (('L', 1), ('R', -1)): p.foot[s] = v(m * .13, 0, ANKLE + z + up); p.toe[s] = [m * 8, tip]
    p.hips = v(0, -.13 * max(crouch, 0), HIP_Z - .02 + z + up * .9 - .23 * max(crouch, -.05)); p.hrot = [0, 24 * max(crouch, 0) + 2, 0]
    sw = keys(t, (0, 0), (.15, -45), (t0 + .03, 120), (t0 + air, 60), (t0 + air + .09, 35), (.74, 35), (.95, 0), (1, 0))
    p.arm = {s: (sw, 14, 25) for s in 'LR'}; p.head = [0, -14 * max(crouch, 0), 0]
    return p


# --- Mobility and stretching -----------------------------------------------------------------

def leg_swing(t):
    def half(u):
        p = Pose(); k = keys(u, (0, 0), (.10, 1), (.90, 1), (1, 0)); a = math.radians(38 * math.sin(2 * math.pi * 3 * u) * k + 6 * k); L = .81
        p.hips = v(.045 * k, 0, HIP_Z); p.hrot = [0, -4 * math.sin(a), 0]
        p.foot['R'] = lerp(v(-.11, 0, ANKLE), v(-.10, L * math.sin(a), max(HIP_Z - .005 - L * math.cos(a), ANKLE + .03)), k); p.toe['R'] = [-6, -math.degrees(a) * .7]; p.foot['L'] = v(lerp(.11, .08, k), 0, ANKLE)
        p.arm = {'L': (8 + 10 * math.sin(a), 12 + 45 * k, 15), 'R': (8 - 25 * math.sin(a), 12 + 40 * k, 15)}
        return p
    return alternate(half)(t)


def arm_circles(t):
    p = Pose(); q = p.hips[2]; a = 2 * math.pi * 3 * t; r = 20
    p.hips = v(0, 0, HIP_Z - .01)
    for s, m in (('L', 1), ('R', -1)):
        p.foot[s] = v(m * .15, 0, ANKLE)
        up, fw = math.radians(r * math.cos(a)), math.radians(r * math.sin(a))
        sh = p.hips + v(m * SHOULDER_W, 0, .08 + SPINE + CHEST * .8)
        p.hand[s] = sh + unit(v(m * math.cos(up) * math.cos(fw), math.sin(fw), math.sin(up))) * .525; p.elbow[s] = v(0, -1, -.4)
    return p


def quad_stretch(t):
    def half(u):
        p = Pose(); k = keys(u, (0, 0), (.22, 1), (.82, 1), (1, 0)); m = keys(u, (0, 0), (.11, 1), (.22, 0), (.82, 0), (.91, 1), (1, 0))
        p.hips = v(.035 * k, 0, HIP_Z - .012); p.foot['L'] = v(lerp(.11, .08, k), 0, ANKLE)
        p.foot['R'] = v(-.115, -.23 * k - .22 * m, ANKLE + .67 * k + .10 * m * (1 - k)); p.toe['R'] = [-4 * (1 - k), 195 * k]
        p.knee['R'] = v(0, 1, .15); p.hrot = [0, 2, 0]
        if k > 0:
            reach_for(p, solve(p), 'R', p.foot['R'] + v(-.03, -.06, .045), v(-.6, -1, .1), k)
        p.arm['L'] = (12 * k, 12 + 62 * k, 18)
        return p
    return alternate(half)(t)


def hamstring_stretch(t):
    def half(u):
        p = Pose(); k = keys(u, (0, 0), (.24, 1), (.80, 1), (1, 0)); y = keys(u, (0, 0), (.16, .34), (.86, .34), (1, 0)); air = .07 * (bump(u / .16) + bump((u - .86) / .14))
        p.foot['R'] = v(-.10, y, ANKLE + air); p.toe['R'] = [-3, -28 * k]; p.foot['L'] = v(.11, 0, ANKLE)
        p.hips = v(.02 * k, -.16 * k, HIP_Z - .015 - .16 * k); p.hrot = [0, 48 * k + 1.5 * k * math.sin(2 * math.pi * 3 * u), 0]; p.bend = [0, 8 * k, 0]; p.head = [0, -14 * k, 0]
        if k > 0:
            j = solve(p)
            for s, m in (('L', 1), ('R', -1)): reach_for(p, j, s, lerp(j[f'hip{s}'], j[f'knee{s}'], .80) + v(m * .01, .03, .085), v(m, -.6, .2), k)
        return p
    return alternate(half)(t)


def calf_stretch(t):
    def half(u):
        p = Pose(); k = keys(u, (0, 0), (.24, 1), (.80, 1), (1, 0)); y = keys(u, (0, 0), (.18, .62), (.85, .62), (1, 0)); air = .08 * (bump(u / .18) + bump((u - .85) / .15))
        p.foot['R'] = v(-.10, y, ANKLE + air); p.toe['R'] = [-3, 0]; p.foot['L'] = v(.10, 0, ANKLE); p.toe['L'] = [2, 0]
        p.hips = v(0, .42 * k, HIP_Z - .015 - .10 * k); p.hrot = [0, 16 * k, 0]; p.head = [0, -8 * k, 0]
        if k > 0:
            j = solve(p)
            for s, m in (('L', 1), ('R', -1)): reach_for(p, j, s, j['kneeR'] + v(m * .05, -.10, .085), v(m, -.4, .1), k)
        return p
    return alternate(half)(t)


def breathing(t):
    d = keys(t, (0, 0), (.44, 1), (.54, 1), (.96, 0), (1, 0)); p = Pose(); p.hips = v(0, 0, HIP_Z - .008 + .006 * d)
    for s, m in (('L', 1), ('R', -1)):
        a = math.radians(lerp(12, 168, d)); sh = p.hips + v(m * SHOULDER_W, 0, .08 + SPINE + CHEST * .8)
        p.hand[s] = sh + v(m * math.sin(a), .10, -math.cos(a)) * .515; p.elbow[s] = v(0, -1, 0)
    p.head = [0, -10 * d, 0]
    return p


# name: (function, seconds)
CLIPS = {
    'run': (run, 1.4), 'walk': (walk, 2.2), 'dribble': (dribble, 2.0), 'zigzag': (zigzag, 2.2), 'cone_weave': (cone_weave, 2.2),
    'high_knees': (high_knees, 2.6), 'side_shuffle': (side_shuffle, 3.0),
    'toe_taps': (toe_taps, 2.0), 'inside_touches': (inside_touches, 1.8), 'sole_roll': (sole_roll, 2.6), 'juggle': (juggle, 1.1),
    'pass': (pass_, 2.8), 'pass_left': (lambda t: mirror(pass_(t)), 2.8), 'wall_pass': (wall_pass, 2.8),
    'shot': (shot, 3.0), 'shot_left': (lambda t: mirror(shot(t)), 3.0), 'touch_shot': (touch_shot, 3.2),
    'step_over': (step_over, 3.2), 'drag_back': (drag_back, 3.6),
    'squat': (squat, 3.0), 'lunge': (lunge, 5.0), 'plank': (plank, 4.0), 'balance': (balance, 7.0), 'bridge': (bridge, 3.6),
    'calf_raise': (calf_raise, 2.6), 'jump_land': (jump_land, 2.4),
    'leg_swing': (leg_swing, 7.0), 'arm_circles': (arm_circles, 4.0), 'quad_stretch': (quad_stretch, 8.0),
    'hamstring_stretch': (hamstring_stretch, 8.0), 'calf_stretch': (calf_stretch, 8.0), 'breathing': (breathing, 6.0),
}


def frames(name):
    fn, seconds = CLIPS[name]; n = round(seconds * FPS)
    return [fn(i / n if i < n else 0.0) for i in range(n + 1)]
