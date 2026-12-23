"""The approved SKYFORGE art (December 2026) as code: shapes that are lit by their own roundness, in the colours of the Ruins and the enemies (kit.py).
    python3 tools/skyforge/art/build.py OUT_FOLDER [name ...]     writes the PNGs to OUT_FOLDER, never into assets/ by itself (the owner may have drawn over them)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import art1b, art2b, art3
A = {**art1b.A, **art2b.A, **art3.A}; out = sys.argv[1]; only = sys.argv[2:]
for k, a in A.items():
    if only and k not in only: continue
    p = os.path.join(out, ('ui/lobby/' if k.startswith('mode_') else 'skyforge/') + k + '.png'); os.makedirs(os.path.dirname(p), exist_ok=True); a.img().save(p)
print(len(only or A), 'pictures in', out)
