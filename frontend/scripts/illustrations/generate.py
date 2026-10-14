"""
Original 3S Sports ink-style cricket illustrations.

Every pose is a hand-tuned skeleton (joint coordinates on a 600x700 canvas). Body parts are
merged into silhouettes per depth layer (far limbs / body / near arm), outlined with an
off-white ink line plus a looser second pass, shaded with clipped hatching, and accented with
orange motion trails, so all illustrations share one visual language.

Requires: Python 3.9+ and shapely (`pip install shapely`).
Run from frontend/:  python3 scripts/illustrations/generate.py [pose ...]
Output:              src/assets/illustrations/<pose>.svg (inlined by components/public/Illustration.jsx)
"""
import math
import os
import random
import sys

from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

PAPER = '#F3EFE6'      # ink linework
FILL = '#0C3159'       # near-side fill
FILL_FAR = '#082546'   # far-side fill (depth)
BAT = '#15416F'
ORANGE = '#FF6500'
RED = '#E2401C'

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'assets', 'illustrations')


def cap(a, b, ra, rb):
    """Tapered capsule between two joints."""
    return unary_union([Point(a).buffer(ra, 24), Point(b).buffer(rb, 24)]).convex_hull


def hull(*circles):
    return unary_union([Point(c).buffer(r, 24) for c, r in circles]).convex_hull


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def smooth_path(coords, closed=True):
    """Catmull-Rom spline through points -> cubic Bezier path."""
    pts = list(coords)
    if closed and pts[0] == pts[-1]:
        pts = pts[:-1]
    n = len(pts)
    if n < 3:
        return ''
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d + (' Z' if closed else '')


class Canvas:
    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.out = []

    def el(self, tag, cls, **attrs):
        a = ' '.join(f'{k.replace("_", "-")}="{v}"' for k, v in attrs.items())
        self.out.append(f'<{tag} class="{cls}" {a}/>')

    def line(self, pts, width=2.0, color=PAPER, opacity=1.0, cls='ink', smooth=False, **kw):
        d = smooth_path(pts, closed=False) if smooth and len(pts) > 2 else 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
        self.el('path', cls, d=d, fill='none', stroke=color, stroke_width=width, stroke_linecap='round',
                stroke_linejoin='round', opacity=opacity, pathLength=1, **kw)

    def shape(self, geom, fill, hatch=0, width=3.2):
        polys = list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom]
        for poly in polys:
            ext = poly.simplify(0.7).exterior.coords
            d = smooth_path(ext)
            self.el('path', 'fill', d=d, fill=fill)
            self.el('path', 'ink', d=d, fill='none', stroke=PAPER, stroke_width=width, stroke_linejoin='round', pathLength=1)
            # looser second pass for a hand-drawn feel
            j = [(x + self.rng.uniform(-1.6, 1.6), y + self.rng.uniform(-1.6, 1.6)) for x, y in poly.simplify(3).exterior.coords]
            self.el('path', 'ink sketch', d=smooth_path(j), fill='none', stroke=PAPER, stroke_width=1.1, opacity=0.45, pathLength=1)
        if hatch:
            self.hatch(geom, spacing=hatch)

    def hatch(self, geom, spacing=9, angle=-50):
        minx, miny, maxx, maxy = geom.bounds
        span = (maxx - minx) + (maxy - miny)
        t = math.radians(angle)
        dx, dy = math.cos(t), math.sin(t)
        k = minx - span
        while k < maxx + span:
            seg = LineString([(k, miny - 5), (k + dx / dy * (maxy - miny + 10) if dy else k, maxy + 5)])
            inter = seg.intersection(geom.buffer(-4))
            parts = getattr(inter, 'geoms', [inter])
            for p in parts:
                if p.is_empty or p.length < 6:
                    continue
                (x1, y1), (x2, y2) = p.coords[0], p.coords[-1]
                # shorten for a sketchy, broken hatch
                a, b = lerp((x1, y1), (x2, y2), 0.12), lerp((x1, y1), (x2, y2), 0.78)
                self.line([a, b], width=1.2, opacity=0.38, cls='ink hatch')
            k += spacing

    # ---- props ------------------------------------------------------------
    def head(self, c, facing=-1, helmet=True, cap_=False):
        r = 26
        self.shape(Point(c).buffer(r, 32), FILL)
        fx = facing
        if helmet:
            shell = Polygon([(c[0] - fx * 32, c[1] + 8), (c[0] - fx * 34, c[1] - 14), (c[0] - fx * 18, c[1] - 34),
                             (c[0] + fx * 6, c[1] - 38), (c[0] + fx * 26, c[1] - 22), (c[0] + fx * 30, c[1] - 8),
                             (c[0] + fx * 6, c[1] - 10), (c[0] - fx * 12, c[1] + 8)]).buffer(2)
            self.shape(shell, FILL_FAR, width=3)
            self.line([(c[0] + fx * 24, c[1] - 12), (c[0] + fx * 44, c[1] - 4)], width=4)  # peak
            for i in range(3):  # grille
                x = c[0] + fx * (16 + i * 7)
                self.line([(x, c[1] - 4 + i * 2), (x - fx * 3, c[1] + 22 - i * 3)], width=1.8)
            self.line([(c[0] + fx * 10, c[1] + 16), (c[0] + fx * 26, c[1] + 18), (c[0] + fx * 34, c[1] + 2)], width=1.8, smooth=True)
        elif cap_:
            crown = Polygon([(c[0] - fx * 28, c[1] - 2), (c[0] - fx * 24, c[1] - 26), (c[0] + fx * 2, c[1] - 34),
                             (c[0] + fx * 24, c[1] - 18), (c[0] + fx * 22, c[1] - 8)]).buffer(2)
            self.shape(crown, FILL_FAR, width=3)
            self.line([(c[0] + fx * 18, c[1] - 12), (c[0] + fx * 46, c[1] - 6)], width=4.5)
        else:
            self.line([(c[0] - fx * 26, c[1] - 4), (c[0] - fx * 12, c[1] - 30), (c[0] + fx * 18, c[1] - 22)], width=2.4, smooth=True)
        self.line([(c[0] - fx * 2, c[1] + 2), (c[0] - fx * 7, c[1] + 6), (c[0] - fx * 2, c[1] + 10)], width=1.6, smooth=True)  # ear

    def bat(self, grip, shoulder, toe, w=15):
        dx, dy = toe[0] - shoulder[0], toe[1] - shoulder[1]
        L = math.hypot(dx, dy)
        nx, ny = -dy / L, dx / L
        blade = Polygon([(shoulder[0] + nx * w * 0.75, shoulder[1] + ny * w * 0.75),
                         (toe[0] + nx * w, toe[1] + ny * w),
                         (toe[0] + dx / L * 8, toe[1] + dy / L * 8),
                         (toe[0] - nx * w, toe[1] - ny * w),
                         (shoulder[0] - nx * w * 0.75, shoulder[1] - ny * w * 0.75)]).buffer(2)
        self.shape(blade, BAT, width=3)
        self.line([lerp(shoulder, toe, 0.15), lerp(shoulder, toe, 0.9)], width=1.3, opacity=0.6)
        self.line([grip, shoulder], width=8)
        for t in (0.2, 0.42, 0.64):
            p = lerp(grip, shoulder, t)
            self.line([(p[0] - nx * 4, p[1] - ny * 4), (p[0] + nx * 4, p[1] + ny * 4)], width=1.4, color=FILL)

    def ball(self, c, r=9):
        self.el('circle', 'ball', cx=f'{c[0]:.1f}', cy=f'{c[1]:.1f}', r=r, fill=RED, stroke=PAPER, stroke_width=1.5)
        self.line([(c[0] - r * 0.75, c[1] - r * 0.45), (c[0], c[1] + r * 0.2), (c[0] + r * 0.75, c[1] - r * 0.45)], width=1.3, smooth=True)

    def trail(self, p0, c1, c2, p3, width=7, spread=11):
        for w, op, off in ((width, 0.95, 0), (width * 0.45, 0.6, spread), (width * 0.25, 0.35, spread * 2)):
            d = (f'M{p0[0]:.1f} {p0[1] + off:.1f} C{c1[0]:.1f} {c1[1] + off:.1f} {c2[0]:.1f} {c2[1] + off:.1f} '
                 f'{p3[0]:.1f} {p3[1] + off * 0.3:.1f}')
            self.el('path', 'trail', d=d, fill='none', stroke=ORANGE, stroke_width=w, stroke_linecap='round', opacity=op, pathLength=1)

    def speed(self, x, y, length, count=3, gap=13, color=PAPER, direction=1):
        for i in range(count):
            self.line([(x, y + i * gap), (x + direction * (length - i * 10), y + i * gap)], width=2, color=color, opacity=0.65 - i * 0.15, cls='ink speed')

    def ground(self, x1, x2, y):
        self.line([(x1, y), ((x1 + x2) / 2, y + self.rng.uniform(-1, 1)), (x2, y)], width=2, opacity=0.55, smooth=True)
        self.line([(x1 + 40, y + 9), (x2 - 60, y + 9)], width=1.1, opacity=0.3, cls='ink sketch')

    def stumps(self, x, y, h=110):
        for i in range(3):
            self.line([(x + i * 12, y), (x + i * 12, y - h)], width=4.5)
        self.line([(x - 3, y - h - 4), (x + 27, y - h - 4)], width=3.5, color=ORANGE)

    def svg(self, title, desc):
        body = '\n  '.join(self.out)
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 700" role="img" aria-labelledby="t d">\n'
                f'  <title id="t">{title}</title><desc id="d">{desc}</desc>\n  {body}\n</svg>\n')


def figure(c, J, facing=-1, pads=False, helmet=True, cap_=False, glove=11, props_mid=None, props_front=None, scale=1.0):
    s = scale * 1.55  # athletic build: thickness multiplier for all body parts
    pad = (15 if pads else 11) * s
    # far layer: back arm + back leg
    far = unary_union([
        cap(J['Sb'], J['Eb'], 11 * s, 9 * s), cap(J['Eb'], J['Wb'], 9 * s, 7 * s),
        cap(J['Hb'], J['Kb'], 17 * s, 12 * s), cap(J['Kb'], J['Fb'], pad, 8.5 * s), cap(J['Fb'], J['Tb'], 7 * s, 5 * s),
    ])
    c.shape(far, FILL_FAR, hatch=9)
    c.shape(Point(J['Wb']).buffer(glove * scale, 24), FILL_FAR)
    if pads:
        for t in (0.3, 0.55, 0.8):
            p = lerp(J['Kb'], J['Fb'], t)
            c.line([(p[0] - 10 * s, p[1]), (p[0] + 10 * s, p[1])], width=1.4, opacity=0.6)
    # body layer: torso, neck, near leg
    waist = lerp(J['N'], J['P'], 0.68)
    body = unary_union([
        hull((J['Sf'], 13 * s), (J['Sb'], 13 * s), (lerp(J['N'], J['P'], 0.22), 20 * s), (waist, 17 * s)),
        hull((waist, 17 * s), (J['Hf'], 16 * s), (J['Hb'], 16 * s)),
        cap(J['H'], J['N'], 7 * s, 9 * s),
        cap(J['Hf'], J['Kf'], 17 * s, 12 * s), cap(J['Kf'], J['Ff'], pad + 1, 9 * s), cap(J['Ff'], J['Tf'], 7 * s, 5 * s),
    ])
    c.shape(body, FILL)
    # details: belt and pad straps
    hip_mid = lerp(J['Hf'], J['Hb'], 0.5)
    c.line([lerp(J['Hf'], waist, 0.35), lerp(J['Hb'], waist, 0.35)], width=1.6, opacity=0.7)
    if pads:
        for t in (0.25, 0.5, 0.75):
            p = lerp(J['Kf'], J['Ff'], t)
            c.line([(p[0] - 12 * s, p[1]), (p[0] + 12 * s, p[1])], width=1.6, opacity=0.75)
    else:
        c.line([lerp(J['Kf'], J['Hf'], 0.08), lerp(J['Kf'], J['Ff'], 0.1)], width=1.3, opacity=0.5)
    _ = hip_mid
    c.head(J['H'], facing, helmet=helmet, cap_=cap_)
    if props_mid:
        props_mid(c)
    near = unary_union([cap(J['Sf'], J['Ef'], 12 * s, 9.5 * s), cap(J['Ef'], J['Wf'], 9.5 * s, 7.5 * s)])
    c.shape(near, FILL)
    if props_front:
        props_front(c)
    c.shape(Point(J['Wf']).buffer(glove * scale, 24), FILL)


POSES = {}


def pose(name, title, desc):
    def deco(fn):
        POSES[name] = (fn, title, desc)
        return fn
    return deco


@pose('cover-drive', 'Batter playing a cover drive', 'Ink illustration of a batter leaning into a front-foot cover drive, with an orange motion trail following the bat.')
def cover_drive(c):
    J = dict(H=(226, 160), N=(258, 206), P=(316, 318),
             Sb=(278, 212), Eb=(264, 268), Wb=(216, 306),
             Sf=(244, 216), Ef=(204, 240), Wf=(206, 302),
             Hb=(326, 322), Kb=(380, 420), Fb=(430, 504), Tb=(458, 498),
             Hf=(304, 326), Kf=(226, 404), Ff=(172, 502), Tf=(134, 508))
    c.trail((368, 110), (250, 26), (64, 220), (110, 452))
    c.ground(70, 530, 518)
    figure(c, J, pads=True, props_mid=lambda c: c.bat((214, 292), (186, 346), (114, 454)))
    c.ball((82, 470))
    c.speed(22, 457, 40)


@pose('fast-bowler', 'Fast bowler at the moment of delivery', 'Ink illustration of a fast bowler releasing the ball at the top of the action, front leg braced, with an orange arc tracing the bowling arm.')
def fast_bowler(c):
    J = dict(H=(262, 176), N=(296, 216), P=(330, 322),
             Sb=(316, 222), Eb=(262, 248), Wb=(276, 296),
             Sf=(302, 214), Ef=(312, 136), Wf=(300, 62),
             Hb=(342, 326), Kb=(410, 392), Fb=(476, 418), Tb=(500, 398),
             Hf=(318, 330), Kf=(256, 420), Ff=(206, 510), Tf=(174, 514))
    c.trail((450, 330), (520, 140), (390, 26), (304, 60), width=8, spread=12)
    c.ground(60, 540, 522)
    c.stumps(90, 520, 105)
    figure(c, J, helmet=False, glove=9)
    c.ball((286, 44))
    c.speed(510, 300, -50, gap=14)


@pose('pull-shot', 'Batter playing a pull shot', 'Ink illustration of a batter rocking onto the back foot and pulling the ball, bat horizontal, with an orange trail sweeping across the body.')
def pull_shot(c):
    J = dict(H=(252, 156), N=(276, 206), P=(306, 318),
             Sb=(292, 214), Eb=(326, 258), Wb=(306, 240),
             Sf=(262, 216), Ef=(236, 258), Wf=(294, 244),
             Hb=(320, 322), Kb=(348, 420), Fb=(362, 512), Tb=(394, 516),
             Hf=(296, 328), Kf=(232, 398), Ff=(196, 486), Tf=(164, 480))
    c.trail((120, 300), (180, 210), (380, 170), (476, 214), width=7)
    c.ground(90, 520, 524)
    figure(c, J, pads=True, props_front=lambda c: c.bat((300, 242), (342, 236), (468, 218)))
    c.ball((520, 196))
    c.speed(536, 184, 40)


@pose('diving-catch', 'Fielder diving to take a catch', 'Ink illustration of a fielder fully stretched in a dive, hands reaching out to take the ball, with orange motion lines.')
def diving_catch(c):
    J = dict(H=(176, 302), N=(226, 318), P=(346, 348),
             Sb=(238, 322), Eb=(180, 306), Wb=(130, 298),
             Sf=(222, 314), Ef=(160, 282), Wf=(108, 266),
             Hb=(350, 358), Kb=(432, 382), Fb=(508, 410), Tb=(530, 398),
             Hf=(356, 350), Kf=(446, 332), Ff=(528, 346), Tf=(552, 332))
    c.trail((360, 120), (250, 100), (140, 170), (100, 252), width=6)
    figure(c, J, helmet=False, cap_=True, glove=12)
    c.ball((92, 258))
    c.ground(120, 560, 470)
    for x in (180, 230, 290):
        c.line([(x, 462), (x - 16, 446)], width=1.5, opacity=0.5)
    c.speed(560, 360, 30, count=3)


@pose('wicketkeeper', 'Wicketkeeper ready to collect the ball', 'Ink illustration of a wicketkeeper in a low crouch with gloves forward, watching the ball come through, with an orange trail.')
def wicketkeeper(c):
    J = dict(H=(252, 288), N=(276, 334), P=(336, 406),
             Sb=(286, 340), Eb=(246, 390), Wb=(220, 420),
             Sf=(266, 338), Ef=(228, 380), Wf=(206, 412),
             Hb=(346, 410), Kb=(298, 456), Fb=(352, 524), Tb=(326, 530),
             Hf=(326, 416), Kf=(262, 446), Ff=(298, 526), Tf=(266, 530))
    c.trail((40, 300), (90, 340), (130, 380), (192, 404), width=6)
    c.stumps(122, 536, 100)
    c.ground(60, 520, 538)
    figure(c, J, pads=True, glove=15)
    c.ball((186, 404))


@pose('celebration', 'Batter celebrating a milestone', 'Ink illustration of a batter raising the bat high in celebration, with orange burst lines.')
def celebration(c):
    J = dict(H=(300, 222), N=(302, 272), P=(306, 390),
             Sb=(332, 282), Eb=(380, 248), Wb=(370, 196),
             Sf=(274, 282), Ef=(238, 222), Wf=(230, 160),
             Hb=(320, 398), Kb=(350, 498), Fb=(368, 594), Tb=(396, 600),
             Hf=(292, 400), Kf=(260, 498), Ff=(244, 594), Tf=(214, 600))
    for ang in range(200, 341, 28):
        a = math.radians(ang)
        cx, cy = 222, 100
        c.line([(cx + math.cos(a) * 70, cy + math.sin(a) * 70), (cx + math.cos(a) * 104, cy + math.sin(a) * 104)], width=4, color=ORANGE, cls='trail')
    c.ground(150, 460, 606)
    figure(c, J, pads=True, facing=-1, props_mid=lambda c: c.bat((230, 164), (226, 122), (218, 34)))


@pose('nets-practice', 'Young player practising in the nets', 'Ink illustration of a young batter playing a forward defence inside practice nets.')
def nets_practice(c):
    # practice net in the background
    for x in (100, 520):
        c.line([(x, 560), (x, 130)], width=3, opacity=0.6)
    c.line([(100, 130), (520, 130)], width=2.5, opacity=0.5)
    for i in range(1, 14):
        x = 100 + i * 30
        c.line([(x, 132), (x + 6, 556)], width=0.9, opacity=0.22, cls='ink sketch')
    for j in range(1, 14):
        y = 130 + j * 31
        c.line([(102, y), (518, y + 3)], width=0.9, opacity=0.22, cls='ink sketch')
    s = 0.86
    J = dict(H=(300, 252), N=(316, 292), P=(348, 386),
             Sb=(330, 298), Eb=(304, 340), Wb=(282, 372),
             Sf=(306, 296), Ef=(276, 322), Wf=(276, 366),
             Hb=(358, 390), Kb=(384, 460), Fb=(402, 532), Tb=(426, 532),
             Hf=(338, 392), Kf=(286, 448), Ff=(258, 528), Tf=(230, 530))
    c.ground(110, 510, 542)
    figure(c, J, pads=True, scale=s, props_front=lambda c: c.bat((278, 360), (274, 394), (268, 494), w=13))
    c.ball((242, 492), r=8)
    c.trail((130, 380), (170, 420), (210, 470), (232, 488), width=5)


@pose('coach', 'Coach demonstrating batting technique', 'Ink illustration of a coach in a cap holding a bat and pointing as he explains technique.')
def coach(c):
    J = dict(H=(276, 146), N=(282, 198), P=(292, 316),
             Sb=(298, 208), Eb=(244, 196), Wb=(190, 182),
             Sf=(268, 210), Ef=(246, 268), Wf=(236, 326),
             Hb=(302, 322), Kb=(316, 420), Fb=(326, 512), Tb=(298, 518),
             Hf=(282, 322), Kf=(268, 420), Ff=(258, 512), Tf=(228, 518))
    c.ground(130, 470, 524)
    figure(c, J, helmet=False, cap_=True, glove=9, props_front=lambda c: c.bat((236, 322), (232, 364), (222, 494)))
    # instruction cue: dashed orange arc from the pointing hand
    c.el('path', 'trail', d='M176 176 C140 150 110 168 96 206', fill='none', stroke=ORANGE, stroke_width=4,
         stroke_linecap='round', stroke_dasharray='2 12', opacity=0.9)
    c.el('path', 'trail', d='M86 196 l10 12 l12 -10', fill='none', stroke=ORANGE, stroke_width=4, stroke_linecap='round', stroke_linejoin='round')
    # training cones
    for x in (120, 420):
        c.shape(Polygon([(x - 14, 522), (x, 488), (x + 14, 522)]).buffer(1.5), FILL_FAR, width=2.4)
        c.line([(x - 8, 508), (x + 8, 508)], width=2.5, color=ORANGE)


def main(only=None):
    os.makedirs(OUT, exist_ok=True)
    for i, (name, (fn, title, desc)) in enumerate(POSES.items()):
        if only and name not in only:
            continue
        c = Canvas(seed=i + 7)
        fn(c)
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as fh:
            fh.write(c.svg(title, desc))
        print('wrote', name)


if __name__ == '__main__':
    main(sys.argv[1:] or None)
