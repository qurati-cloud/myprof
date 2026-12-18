"""Check that no exercise in a book repeats another.

python3 check_repeats.py adult1

Reports:
* a word practised twice in the same kind of exercise anywhere in the book (copying, splitting, joining, missing letter,
  dictation, translation);
* a word that is both copied and translated by the hour's extra exercises (each word goes to one of them);
* a session with two exercises of the same kind (two copies, two translations...).
Exits 1 if anything is found.
"""
import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

PRACTICE = ('copy', 'split', 'connect', 'missing', 'dictation', 'tr_from', 'tr_to', 'tr_text_to', 'tr_text_from')


def words_of(x):
    out = []
    for it in x.items:
        if isinstance(it, str):
            out.append(it)
        elif x.kind == 'missing':
            out.append(it[0])
        elif isinstance(it, tuple):
            out.append(it[0])
    return out


def single_letter(w):
    from engine import bare
    return len(bare(w).replace(' ', '')) <= 1


def main(book):
    units = importlib.import_module(f'{book}.book').units()
    seen = {}      # (kind family, word) -> first place
    bad = []
    copied, translated = {}, {}
    for u in units:
        for i, s in enumerate(u.sessions, 1):
            where = f'U{u.no} S{i}'
            kinds = [x.kind for x in s.exs if x.kind in PRACTICE + ('memory',)]
            for k in set(kinds):
                if kinds.count(k) > 1:
                    bad.append(f'{where}: {kinds.count(k)} exercises of kind {k}')
            for x in s.exs:
                if x.kind not in PRACTICE:
                    continue
                fam = 'translation' if x.kind.startswith('tr_') else x.kind
                for w in words_of(x):
                    if x.kind == 'dictation' and single_letter(w):
                        continue
                    key = (fam, w)
                    if key in seen:
                        bad.append(f'{where}: «{w}» again in {fam} (first in {seen[key]})')
                    else:
                        seen[key] = where
                    if x.kind == 'copy':
                        copied.setdefault(w, where)
                    elif fam == 'translation':
                        translated.setdefault(w, where)
    for w in sorted(set(copied) & set(translated)):
        bad.append(f'«{w}» copied ({copied[w]}) and translated ({translated[w]})')
    for b in bad:
        print(b)
    n_copy = sum(1 for u in units for s in u.sessions for x in s.exs if x.kind == 'copy')
    n_tr = sum(1 for u in units for s in u.sessions for x in s.exs if x.kind.startswith('tr_'))
    print(f'{book}: {len(copied)} words copied in {n_copy} exercises, {len(translated)} items translated in {n_tr} exercises; '
          f'repeats found: {len(bad)}')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
