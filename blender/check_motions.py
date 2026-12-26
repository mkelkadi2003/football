"""Sanity checks for motions.py. Run: python blender/check_motions.py"""
import re, sys
from pathlib import Path
import numpy as np
from motions import CLIPS, FPS, frames, solve

here = Path(__file__).parent
wanted = set(re.findall(r"animation: '(\w+)'", (here.parent / 'src/lib/exercises.ts').read_text(encoding='utf8')))
bad = [f'missing clip {n}' for n in sorted(wanted - set(CLIPS))]
bones = [('hips', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'head'), ('head', 'top')] + \
        [(a + s, b + s) for s in 'LR' for a, b in (('hip', 'knee'), ('knee', 'ankle'), ('ankle', 'toe'), ('sh', 'el'), ('el', 'wr'))] + [('shL', 'shR'), ('hipL', 'hipR')]
for name in CLIPS:
    ps = frames(name); js = [solve(p) for p in ps]
    over = max(j['over'][s] for j in js for s in 'LR')
    low = min(j[k][2] for j in js for b in bones for k in b)
    pts = np.array([[j[k] for b in bones for k in b] for j in js])
    speed = np.linalg.norm(np.diff(pts, axis=0), axis=2).max() * FPS
    seam = np.linalg.norm(pts[-1] - pts[-2], axis=1).max() * FPS
    limit = 22 if 'shot' in name else 14
    msg = f'{name:18} overreach {over*100:6.1f}cm  lowest {low*100:5.1f}cm  peak {speed:5.1f}m/s  seam {seam:5.1f}m/s'
    fail = over > .02 or low < -.005 or speed > limit or not np.isfinite(pts).all()
    print(('FAIL ' if fail else 'ok   ') + msg)
    if fail: bad.append(name)
if bad: sys.exit('Failed: ' + ', '.join(bad))
