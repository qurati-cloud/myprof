"""Fold each unit's self-test into the unit's last lesson as ordinary pages.

Learners see one page after another (explanation or exercise) instead of a separate
"before/after" test card. The questions are the unit's approved exit questions.
Idempotent: earlier check pages (ids starting 'check') are replaced.

    python3 scripts/unit_checks.py
"""
import json
from pathlib import Path

CUR = Path(__file__).resolve().parent.parent / 'academy' / 'curriculum.json'
INTRO = 'أَجِبْ عَنْ هَذِهِ الْأَسْئِلَةِ لِتَرَى مَا تَعَلَّمْتَ فِي هَذِهِ الْوَحْدَةِ.'


def pages(unit):
    out = [{'id': 'check-intro', 'type': 'animatedBoard', 'title': '✅ اِخْتَبِرْ نَفْسَكَ',
            'lines': [INTRO], 'content': INTRO}]
    last_passage = None
    for i, q in enumerate(unit['exit'], 1):
        if q.get('passage') and q['passage'] != last_passage:
            last_passage = q['passage']
            out.append({'id': f'check-read{i}', 'type': 'reading', 'title': 'اِقْرَأْ',
                        'paragraphs': [q['passage']], 'content': q['passage']})
        prompt = q.get('prompt') or 'اِخْتَرِ الْمُطَابِقَ: ' + q['answer']
        out.append({'id': f'check{i}', 'type': 'quiz', 'skill': 'اختبار الوحدة',
                    'spec': {'type': 'quiz', 'prompt': prompt, 'items': q['choices'], 'answers': [q['answer']]}})
    return out


def main():
    cur = json.loads(CUR.read_text())
    done = 0
    for unit in cur.get('unitAssessments', []):
        lessons = [l for l in cur['lessons'] if l['track'] == unit['track'] and l['level'] == unit['level']
                   and l.get('unitNumber') == unit['unitNumber'] and l.get('published')]
        if not lessons:
            continue
        last = lessons[-1]
        last['blocks'] = [b for b in last['blocks'] if not str(b.get('id', '')).startswith('check')] + pages(unit)
        done += 1
    CUR.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    print(done, 'units now end with self-test pages')


if __name__ == '__main__':
    main()
