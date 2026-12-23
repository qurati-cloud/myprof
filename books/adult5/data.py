"""All Book 5 data in one place: the matn (MATN), the grammar commentary and exercises (N), morphology (S), spelling (I),
rhetoric (B) and expression (T), each keyed by unit number (weeks 8 and 16 are review weeks)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult5.matn import MATN  # noqa: E402,F401
from adult5.nahw_a import N as _A  # noqa: E402
from adult5.nahw_b import N as _B  # noqa: E402
from adult5.nahw_c import N as _C  # noqa: E402
from adult5.sarf import S  # noqa: E402,F401
from adult5.imla import I  # noqa: E402,F401
from adult5.balagha import B  # noqa: E402,F401
from adult5.tabir import T  # noqa: E402,F401

N = {**_A, **_B, **_C}
UNIT_NOS = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]
for _d in (MATN, N, S, I, B, T):
    assert sorted(_d) == UNIT_NOS, sorted(_d)
COLORS = {1: '#0f766e', 2: '#1d4ed8', 3: '#7c3aed', 4: '#b45309', 5: '#be123c', 6: '#047857', 7: '#4338ca', 9: '#a16207',
          10: '#0e7490', 11: '#9333ea', 12: '#c2410c', 13: '#15803d', 14: '#1e40af', 15: '#9f1239'}
