"""All Book 2 unit data in one dict: unit number → content (weeks 8 and 16 are review weeks, built in reviews.py)."""
from adult2.data_a import U as _A
from adult2.data_b import U as _B
from adult2.data_c import U as _C
from adult2.data_d import U as _D

U = {**_A, **_B, **_C, **_D}
KEYS = sorted(_A[1])
for _n, _u in U.items():
    assert sorted(_u) == KEYS, (_n, set(KEYS) ^ set(_u))
