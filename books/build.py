"""Build a book: python3 build.py adult1 [--html-only]. Output goes to books/out/ (not committed).

The font file is not in the repository (licence). Put it at books/fonts/TraditionalArabic.ttf."""
import importlib
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else 'adult1'
    book = importlib.import_module(f'{name}.book')
    out = ROOT / 'out'
    out.mkdir(exist_ok=True)
    if not (ROOT / 'fonts' / 'TraditionalArabic.ttf').exists():
        print('warning: books/fonts/TraditionalArabic.ttf is missing; the PDF will use a fallback font')
    for edition, html in (('student', book.student_html()), ('teacher', book.teacher_html())):
        f = out / f'{name}-{edition}.html'
        f.write_text(html, encoding='utf-8')
        print('wrote', f)
        if '--html-only' not in sys.argv:
            pdf = out / f'{book.FILE_TITLES[edition]}.pdf'
            subprocess.run(['node', str(ROOT / 'pdf.cjs'), str(f), str(pdf), book.FOOTER[edition]], check=True)
            print('wrote', pdf)


if __name__ == '__main__':
    main()
