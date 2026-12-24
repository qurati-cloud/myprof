"""All Book 6 data in one place: the matn (MATN), the grammar commentary and exercises (N), morphology (S),
prosody lessons (B) and their applications with dictation (I), and expression (T), each keyed by unit number
(weeks 8 and 16 are review weeks)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult6.matn import MATN  # noqa: E402,F401
from adult6.nahw_a import N as _A  # noqa: E402
from adult6.nahw_b import N as _B  # noqa: E402
from adult6.nahw_c import N as _C  # noqa: E402
from adult6.sarf import S  # noqa: E402,F401
from adult6.arud import B, I  # noqa: E402,F401
from adult6.tabir import T  # noqa: E402,F401

N = {**_A, **_B, **_C}
UNIT_NOS = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]
for _d in (MATN, N, S, I, B, T):
    assert sorted(_d) == UNIT_NOS, sorted(_d)
COLORS = {1: '#9f1239', 2: '#0f766e', 3: '#1e40af', 4: '#a16207', 5: '#7c3aed', 6: '#be123c', 7: '#047857', 9: '#c2410c',
          10: '#4338ca', 11: '#0e7490', 12: '#b45309', 13: '#15803d', 14: '#9333ea', 15: '#1d4ed8'}
