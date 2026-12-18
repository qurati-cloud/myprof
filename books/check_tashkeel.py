"""Check that every Arabic word a learner sees in a student edition is fully vocalised.

python3 check_tashkeel.py out/adult1-student.html

A letter needs a mark (haraka, sukun, shadda or tanween) unless it is: alif, alif maqsura or alif madda;
waw after damma or yaa after kasra (madd); the lam of «ال» before a doubled (shamsi) letter;
a lone letter or letter shape (letter cards, forms, labels); or a waw/alif in the plural «ـوا».
The name of Allah is written as the author writes it: «اللهُ، اللهِ».
"""
import re
import sys
from html.parser import HTMLParser

MARKS = set('\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652')
AR = re.compile(r'[\u0621-\u064a]')
EXEMPT = set('اىآ')


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.stack = []
        self.chunks = []

    def handle_starttag(self, tag, attrs):
        cls = dict(attrs).get('class') or ''
        skip = tag in ('style', 'title', 'script') or 'en' in cls.split() or 'bare' in cls.split()
        if tag in ('br', 'meta', 'link', 'img'):
            return
        self.stack.append(skip)
        self.skip += skip

    def handle_endtag(self, tag):
        if tag in ('br', 'meta', 'link', 'img'):
            return
        if self.stack:
            self.skip -= self.stack.pop()

    def handle_data(self, data):
        if not self.skip:
            self.chunks.append(data)


JALALA = re.compile('^(?:[وفب][\u064e\u0650]?)?الله[\u064e\u064f\u0650]$')  # the author writes «اللهُ / اللهِ» without marks on the lams


def problems(word):
    if JALALA.match(word):
        return []
    letters = [(i, c) for i, c in enumerate(word) if AR.match(c)]
    if len(letters) <= 1 or 'ـ' in word:
        return []
    out = []
    for n, (i, c) in enumerate(letters):
        nxt = word[i + 1] if i + 1 < len(word) else ''
        if nxt in MARKS or c in EXEMPT:
            continue
        j = i - 1
        prev_marks = ''
        while j >= 0 and word[j] in MARKS:
            prev_marks += word[j]
            j -= 1
        if c == 'و' and '\u064f' in prev_marks:
            continue
        if c == 'ي' and '\u0650' in prev_marks:
            continue
        if c == 'ل' and i > 0 and word[i - 1] == 'ا' and i + 2 < len(word) and '\u0651' in word[i + 2:i + 4]:
            continue  # «ال» before a shamsi letter
        if c == 'ل' and i > 0 and word[i - 1] in 'ِ' and i + 2 < len(word) and '\u0651' in word[i + 2:i + 4] and word[:i].endswith('لِ'):
            continue  # لِلشَّمْسِ
        if c == 'و' and nxt == 'ا' and i + 2 >= len(word):
            continue  # plural waw
        out.append(c)
    return out


def main(path):
    p = Text()
    src = open(path, encoding='utf-8').read()
    src = re.sub(r'<span class=hl>(.*?)</span>', r'\1', src)  # highlights sit inside words
    p.feed(src)
    text = ' '.join(p.chunks)
    bad = {}
    for w in re.findall(r'[\u0621-\u0652ـ]+', text):
        pr = problems(w)
        if pr:
            bad[w] = bad.get(w, 0) + 1
    for w, n in sorted(bad.items(), key=lambda x: -x[1]):
        print(n, w)
    print('words with a missing mark:', len(bad))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
