#!/usr/bin/env python3
"""Cut the mark-scheme rows for the selected questions into one PDF.

  python tools/qp-extract-ms.py            build the PDF
  python tools/qp-extract-ms.py --list     show the rows found for each question

Mark schemes are tables: each row is labelled with its question part (e.g.
"4(a)(ii)"). A question's rows are cropped off their page as a band, from the
table header above the first row to just before the next question's row, so the
answers keep their layout and the marks column.
"""
import importlib.util
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path("subjects/biology")
OUT = ROOT / "selected-question-markschemes.pdf"

_spec = importlib.util.spec_from_file_location("qp", Path(__file__).with_name("qp-extract.py"))
qp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(qp)

ROW = re.compile(r"^(\d{1,2})\s*(\([a-z]+\)\s*)*$")


def lines_of(page):
    """(y0, y1, x0, text) for every text line on the page."""
    out = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for ln in b["lines"]:
            t = "".join(s["text"] for s in ln["spans"]).strip()
            if t:
                out.append((ln["bbox"][1], ln["bbox"][3], ln["bbox"][0], t))
    return out


def rows_of(lines):
    """(y0, question number) for the table rows on a page.

    Row labels sit in the left margin ("4", "4(a)", "4 (a) (ii)"); the answer
    column starts further right, so the x limit keeps answer cells out.
    """
    return [(y0, int(m.group(1))) for y0, _, x0, t in lines
            if x0 < 106 and (m := ROW.match(t))]


def all_rows(doc):
    """(page, y0, question number) for every table row, in reading order."""
    rows = [(p, y, num) for p in range(len(doc))
            for y, num in rows_of(lines_of(doc[p]))]
    rows.sort()
    return rows


def bands(doc, n):
    """[(page index, clip rect)] covering question n, in order.

    A question's rows are consecutive in the table, but one question can also
    have a stray row later in the file (a reflowed table), and a page can carry
    no row label at all (a merged cell continuing), so each run of consecutive
    rows is cropped from its first row to just before the next question's row.
    """
    rows = all_rows(doc)
    idx = [i for i, r in enumerate(rows) if r[2] == n]
    if not idx:
        return []

    runs, start, prev = [], idx[0], idx[0]
    for i in idx[1:]:
        if i != prev + 1:
            runs.append((start, prev))
            start = i
        prev = i
    runs.append((start, prev))

    out = []
    for a, b in runs:
        p0, y0, _ = rows[a]
        if b + 1 < len(rows):
            p1, y1 = rows[b + 1][0], rows[b + 1][1]
        else:  # last question in the file: stop on its own last page
            p1, y1 = rows[b][0], None
        for p in range(p0, p1 + 1):
            page = doc[p]
            lines = lines_of(page)
            if not lines:  # scanned page: keep it whole
                out.append((p, page.rect))
                continue
            top = max(min(y for y, *_ in lines) - 5, 20)
            bottom = page.rect.height - 25
            if p == p0:
                top = y0 - 6
                head = [y for y, _, x0, t in lines if t == "Question" and x0 < 106 and y < y0]
                if head:
                    top = max(head) - 5
            if p == p1 and y1 is not None:
                bottom = y1
                head = [y for y, _, x0, t in lines
                        if t == "Question" and x0 < 106 and top < y < y1]
                if head:
                    bottom = max(head) - 4
            body = [yl for y0_, yl, _, _ in lines if y0_ >= top - 1 and yl <= bottom]
            bottom = min(max(body) + 5, bottom) if body else bottom
            if bottom - top < 4:
                continue
            out.append((p, pymupdf.Rect(0, max(top, 15), page.rect.width, bottom)))
    return out


def main():
    listing = "--list" in sys.argv
    writer = pymupdf.open()
    toc, missing, empty = [], [], []

    for session, papers in qp.SELECTED.items():
        for paper, numbers in papers.items():
            src = ROOT / "mark-schemes" / f"{qp.FILES[session]}_{paper}_MS.pdf"
            doc = pymupdf.open(src)
            for n in numbers:
                got = bands(doc, n)
                if not got:
                    missing.append(f"{session} {paper} Q{n}")
                    continue
                start = len(writer) + 1
                blank = 0
                for page_no, clip in got:
                    page = writer.new_page(width=clip.width, height=clip.height)
                    page.show_pdf_page(page.rect, doc, page_no, clip=clip)
                    if not page.get_pixmap(dpi=30).samples.strip(b"\xff"):
                        writer.delete_page(len(writer) - 1)  # source page was blank
                        blank += 1
                if len(writer) < start:
                    empty.append(f"{session} {paper} Q{n}")
                    continue
                toc.append([1, f"{session} · Paper {qp.LABEL[paper]} · Question {n}", start])
                if listing:
                    print(f"{session:8s} {paper:3s} Q{n:<2d} " +
                          " ".join(f"p{p+1}[{c.y0:.0f}-{c.y1:.0f}]" for p, c in got) +
                          (f"  ({blank} blank page dropped)" if blank else ""))
            doc.close()

    for label, items in (("NO ROWS", missing), ("BLANK CLIP", empty)):
        if items:
            print(f"{label}: " + ", ".join(items))
    if missing or empty:
        return 1
    if listing:
        return 0

    writer.set_toc(toc)
    writer.save(OUT)
    print(f"{OUT}: {len(writer)} pages, {len(toc)} questions")
    writer.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
