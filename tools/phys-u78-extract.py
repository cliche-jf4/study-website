#!/usr/bin/env python3
"""Build the Physics Unit 7 & 8 model mock and its mark scheme.

  python tools/phys-u78-extract.py            build both PDFs
  python tools/phys-u78-extract.py --list     show the page ranges used

All 78 Radioactivity and Astrophysics questions from the Physics past papers
are grouped Unit 7 then Unit 8. The question paper copies each question's pages;
the mark scheme crops each question's band off its pages so adjacent questions
on the same page are left out.
"""
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path("subjects/physics")
QP_OUT = ROOT / "unit-7-and-8-model-mock.pdf"
MS_OUT = ROOT / "unit-7-and-8-markscheme.pdf"

# (topic, paper prefix, question, marks, (QP first page, QP last page)), 1-based inclusive
QUESTIONS = [
    # Unit 7 — Radioactivity and Particles (343 marks)
    ("Unit 7", "2022_Jan_P1", 2, 5, (8, 9)),
    ("Unit 7", "2022_Jan_P1R", 1, 5, (4, 5)),
    ("Unit 7", "2022_Jan_P1R", 2, 8, (6, 7)),
    ("Unit 7", "2022_Jan_P1R", 5, 12, (12, 13)),
    ("Unit 7", "2022_Jan_P2", 3, 5, (7, 7)),
    ("Unit 7", "2022_Jan_P2R", 5, 9, (12, 13)),
    ("Unit 7", "2022_May-June_P1", 2, 6, (4, 5)),
    ("Unit 7", "2022_May-June_P1", 5, 9, (12, 14)),
    ("Unit 7", "2022_May-June_P1R", 7, 11, (16, 17)),
    ("Unit 7", "2022_May-June_P2", 5, 9, (16, 17)),
    ("Unit 7", "2023_Jan_P1", 4, 15, (9, 11)),
    ("Unit 7", "2023_Jan_P1R", 5, 10, (14, 15)),
    ("Unit 7", "2023_Jan_P1R", 9, 10, (22, 23)),
    ("Unit 7", "2023_Jan_P2", 3, 7, (6, 7)),
    ("Unit 7", "2023_May-June_P1", 1, 8, (4, 5)),
    ("Unit 7", "2023_May-June_P1R", 7, 15, (19, 21)),
    ("Unit 7", "2023_May-June_P2", 5, 9, (14, 15)),
    ("Unit 7", "2023_Nov_P1", 7, 12, (18, 20)),
    ("Unit 7", "2023_Nov_P1", 9, 11, (25, 27)),
    ("Unit 7", "2023_Nov_P2", 1, 7, (4, 5)),
    ("Unit 7", "2024_May-June_P1", 2, 5, (4, 5)),
    ("Unit 7", "2024_May-June_P1R", 8, 13, (20, 23)),
    ("Unit 7", "2024_May-June_P2R", 2, 5, (6, 6)),
    ("Unit 7", "2024_Nov_P1", 4, 11, (10, 11)),
    ("Unit 7", "2024_Nov_P2", 1, 5, (3, 3)),
    ("Unit 7", "2025_May-June_P1", 4, 8, (14, 16)),
    ("Unit 7", "2025_May-June_P1", 9, 8, (30, 31)),
    ("Unit 7", "2025_May-June_P1R", 5, 10, (16, 18)),
    ("Unit 7", "2025_May-June_P2", 6, 5, (21, 23)),
    ("Unit 7", "2025_May-June_P2R", 2, 7, (6, 7)),
    ("Unit 7", "2025_Nov_P1", 5, 10, (12, 13)),
    ("Unit 7", "2025_Nov_P2", 8, 13, (18, 20)),
    ("Unit 7", "2026_June_P1", 7, 12, (18, 19)),
    ("Unit 7", "2026_June_P1R", 6, 7, (17, 17)),
    ("Unit 7", "2026_June_P1R", 10, 13, (27, 29)),
    ("Unit 7", "2026_June_P2", 4, 10, (10, 11)),
    ("Unit 7", "2026_June_P2R", 3, 10, (8, 9)),
    ("Unit 7", "2026_June_P2R", 6, 8, (19, 21)),

    # Unit 8 — Astrophysics (317 marks)
    ("Unit 8", "2022_Jan_P1", 8, 11, (23, 25)),
    ("Unit 8", "2022_Jan_P1R", 6, 11, (14, 15)),
    ("Unit 8", "2022_Jan_P2", 8, 7, (20, 21)),
    ("Unit 8", "2022_Jan_P2R", 6, 9, (14, 15)),
    ("Unit 8", "2022_May-June_P1", 1, 7, (3, 3)),
    ("Unit 8", "2022_May-June_P1", 4, 8, (10, 11)),
    ("Unit 8", "2022_May-June_P1R", 1, 4, (3, 3)),
    ("Unit 8", "2022_May-June_P1R", 5, 10, (10, 11)),
    ("Unit 8", "2022_May-June_P2", 6, 8, (18, 18)),
    ("Unit 8", "2022_May-June_P2R", 1, 6, (4, 5)),
    ("Unit 8", "2023_Jan_P1", 8, 8, (22, 23)),
    ("Unit 8", "2023_Jan_P1R", 2, 12, (6, 7)),
    ("Unit 8", "2023_Jan_P2", 8, 9, (18, 19)),
    ("Unit 8", "2023_Jan_P2R", 1, 6, (4, 5)),
    ("Unit 8", "2023_Jan_P2R", 8, 9, (22, 23)),
    ("Unit 8", "2023_May-June_P1R", 2, 7, (6, 7)),
    ("Unit 8", "2023_May-June_P2", 7, 12, (19, 21)),
    ("Unit 8", "2023_May-June_P2R", 8, 15, (18, 21)),
    ("Unit 8", "2023_Nov_P1", 1, 5, (4, 5)),
    ("Unit 8", "2023_Nov_P1", 8, 6, (22, 23)),
    ("Unit 8", "2023_Nov_P2", 8, 5, (24, 25)),
    ("Unit 8", "2024_May-June_P1", 1, 5, (3, 3)),
    ("Unit 8", "2024_May-June_P1", 4, 9, (8, 9)),
    ("Unit 8", "2024_May-June_P1R", 4, 9, (10, 11)),
    ("Unit 8", "2024_May-June_P2", 1, 5, (4, 5)),
    ("Unit 8", "2024_May-June_P2R", 1, 5, (4, 5)),
    ("Unit 8", "2024_Nov_P1", 1, 9, (4, 5)),
    ("Unit 8", "2024_Nov_P1", 11, 5, (29, 29)),
    ("Unit 8", "2024_Nov_P2", 4, 11, (8, 10)),
    ("Unit 8", "2025_May-June_P1", 2, 13, (7, 9)),
    ("Unit 8", "2025_May-June_P1R", 8, 7, (24, 25)),
    ("Unit 8", "2025_May-June_P2", 8, 8, (28, 29)),
    ("Unit 8", "2025_May-June_P2R", 6, 10, (16, 17)),
    ("Unit 8", "2025_Nov_P1", 1, 7, (4, 5)),
    ("Unit 8", "2025_Nov_P2", 6, 7, (14, 15)),
    ("Unit 8", "2026_June_P1", 1, 8, (3, 3)),
    ("Unit 8", "2026_June_P1", 3, 6, (6, 7)),
    ("Unit 8", "2026_June_P1R", 1, 6, (4, 5)),
    ("Unit 8", "2026_June_P2", 7, 7, (20, 21)),
    ("Unit 8", "2026_June_P2R", 1, 5, (4, 5)),
]

QP_TOTAL = re.compile(r"Total\s+for\s+Question\s+(\d+)\s*=\s*([\d.]+)\s+marks", re.I)
MS_TOTAL = re.compile(r"Total\s+for\s+[Qq]uestion\s+(\d+)\s*[:=]\s*([\d.]+)\s*marks?", re.I)


def title(topic, prefix, n):
    date, code = prefix.rsplit("_", 1)
    return f"{topic} · {date.replace('_', ' ')} · Paper {code[1:]} · Question {n}"


def check_start(page, n):
    """True if the page opens with question number n near the top-left."""
    pat = re.compile(rf"^{n}\s+\S")
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for ln in b["lines"]:
            t = "".join(s["text"] for s in ln["spans"]).strip()
            if ln["bbox"][0] < 110 and 40 < ln["bbox"][1] < 280 and pat.match(t):
                return True
    return False


def check_qp(doc, n, marks, a, b):
    bad = []
    if not check_start(doc[a - 1], n):
        bad.append(f"p{a} does not open with Q{n}")
    totals = []
    for p in range(a - 1, b):
        for m in QP_TOTAL.finditer(doc[p].get_text()):
            totals.append((p + 1, int(m.group(1)), float(m.group(2))))
    if (b, n, float(marks)) not in totals:
        bad.append(f"no 'Total for Question {n} = {marks} marks' on p{b}")
    others = [t for t in totals if t[1] != n]
    if others:
        bad.append(f"other question totals in range: {others}")
    return bad


def ms_lines(page):
    """Content text lines on an MS page as (y0, y1, x1, text), excluding footers."""
    out = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for ln in b["lines"]:
            t = "".join(s["text"] for s in ln["spans"]).strip()
            if not t:
                continue
            x0, y0, x1, y1 = ln["bbox"]
            if t.isdigit() and (y0 > 775 or (y0 > 730 and x1 < 140)):
                continue
            if "Pearson Education Limited" in t or "registered office" in t:
                continue
            out.append((y0, y1, x1, t))
    return out


def ms_bands(doc, n, marks):
    """Return (bands, total_pages, problems) for question n's mark scheme."""
    bad = []
    all_lines = []
    for pi in range(3, len(doc)):
        for y0, y1, x1, t in ms_lines(doc[pi]):
            all_lines.append((pi, y0, y1, x1, t))

    totals = []
    for pi, y0, y1, x1, t in all_lines:
        for m in MS_TOTAL.finditer(t):
            totals.append((pi, y0, y1, int(m.group(1)), float(m.group(2))))
    mine = [x for x in totals if x[3] == n]
    if len(mine) != 1:
        return [], [], [f"MS Q{n}: expected one total, found {[(x[0] + 1, x[3], x[4]) for x in totals]}"]
    end_pi, total_y0, total_y1, _, got_marks = mine[0]
    if got_marks != float(marks):
        bad.append(f"MS Q{n}: total {got_marks} != {marks}")

    pat = re.compile(rf"^{n}(?:\s*\(|\s*$)")
    headers = [
        (pi, y0) for pi, y0, y1, x1, t in all_lines
        if 0 <= pi <= end_pi and x1 < 230 and 60 < y0 < 735 and pat.match(t)
    ]
    if len(headers) != 1:
        return [], [], [f"MS Q{n}: expected one question header, found {headers}"]
    start_pi, header_y = headers[0]
    if start_pi > end_pi:
        return [], [], [f"MS Q{n}: header page {start_pi + 1} after total page {end_pi + 1}"]

    bands = []
    for pi in range(start_pi, end_pi + 1):
        page = doc[pi]
        lines = ms_lines(page)
        if not lines:
            continue
        if pi == start_pi:
            prev_totals = [
                y1 for y0, y1, x1, t in lines
                if MS_TOTAL.search(t) and y1 < header_y
            ]
            floor = max(prev_totals) if prev_totals else 0
            heads = [
                y0 for y0, y1, x1, t in lines
                if t == "Question" and x1 < 160 and floor <= y0 < header_y
            ]
            top = (max(heads) if heads else header_y) - 8
        else:
            top = min(y0 for y0, y1, x1, t in lines) - 8
        top = max(top, 6)
        if pi == end_pi:
            bottom = min(total_y1 + 8, page.rect.height - 6)
        else:
            bottom = min(max(y1 for y0, y1, x1, t in lines) + 8, page.rect.height - 6)
        if bottom <= top:
            continue
        clip = pymupdf.Rect(0, top, page.rect.width, bottom)
        # No other question's total may fall inside this question's band.
        for y0, y1, x1, t in lines:
            mid = (y0 + y1) / 2
            if top <= mid <= bottom:
                m = MS_TOTAL.search(t)
                if m and int(m.group(1)) != n:
                    bad.append(f"MS Q{n}: Q{m.group(1)} total inside band on p{pi + 1}")
        bands.append((pi, clip))

    if not bands:
        bad.append(f"MS Q{n}: no band")
    return bands, [end_pi + 1], bad


def apply_hidden_layers(doc, names):
    if not names:
        return
    ocgs = [x for x in range(1, doc.xref_length())
            if doc.xref_get_key(x, "Type") == ("name", "/OCG")]
    off = [x for x in ocgs if doc.xref_get_key(x, "Name")[1] in names]
    if not off:
        return
    refs = lambda xs: "[" + " ".join(f"{x} 0 R" for x in xs) + "]"
    doc.xref_set_key(
        doc.pdf_catalog(), "OCProperties",
        f"<< /OCGs {refs(ocgs)} /D << /OFF {refs(off)} /ON [] /BaseState /ON >> >>",
    )
    assert set(doc.get_layer(-1)["off"]) == set(off), "hidden-layer config did not stick"


def main():
    listing = "--list" in sys.argv
    qp_writer, ms_writer = pymupdf.open(), pymupdf.open()
    qp_toc, ms_toc, problems = [], [], []
    hidden = set()
    topic_marks = {}

    for topic, prefix, n, marks, (qa, qb) in QUESTIONS:
        topic_marks[topic] = topic_marks.get(topic, 0) + marks

        qpdf = ROOT / "past-papers" / f"{prefix}_QP.pdf"
        with pymupdf.open(qpdf) as doc:
            problems += [f"QP {prefix} Q{n}: {x}" for x in check_qp(doc, n, marks, qa, qb)]
            hidden |= {v["name"] for v in doc.get_ocgs().values() if not v["on"]}
            start = len(qp_writer) + 1
            qp_writer.insert_pdf(doc, from_page=qa - 1, to_page=qb - 1)
            qp_toc.append([1, title(topic, prefix, n), start])

        mpdf = ROOT / "mark-schemes" / f"{prefix}_MS.pdf"
        with pymupdf.open(mpdf) as doc:
            bands, ms_pages, bad = ms_bands(doc, n, marks)
            problems += [f"MS {prefix} Q{n}: {x}" for x in bad if not x.startswith(f"MS Q{n}:")]
            if not bands:
                if not bad:
                    problems.append(f"MS {prefix} Q{n}: no band")
                continue
            start = len(ms_writer) + 1
            for p, clip in bands:
                out = ms_writer.new_page(width=clip.width, height=clip.height)
                out.show_pdf_page(out.rect, doc, p, clip=clip)
                if not out.get_pixmap(dpi=30).samples.strip(b"\xff"):
                    ms_writer.delete_page(len(ms_writer) - 1)
            if len(ms_writer) < start:
                problems.append(f"MS {prefix} Q{n}: blank band")
                continue
            ms_toc.append([1, title(topic, prefix, n), start])

        if listing:
            print(f"{topic:7s} {prefix:22s} Q{n:<2d} {marks:2d}m  "
                  f"QP p{qa}-{qb}  MS p{ms_pages[0] if ms_pages else '?'}")

    if topic_marks != {"Unit 7": 343, "Unit 8": 317}:
        problems.append(f"unit totals unexpected: {topic_marks}")

    if problems:
        print("PROBLEM: " + "; ".join(problems))
        return 1
    if listing:
        print(f"Total: {len(QUESTIONS)} questions, {sum(topic_marks.values())} marks")
        return 0

    qp_writer.set_toc(qp_toc)
    qp_writer.set_metadata({
        "title": "Physics Unit 7 & 8 Model Mock — 660 marks",
        "subject": "Unit 7 Radioactivity and Particles; Unit 8 Astrophysics",
        "author": "Study Hub",
    })
    apply_hidden_layers(qp_writer, hidden)
    QP_OUT.parent.mkdir(parents=True, exist_ok=True)
    qp_writer.save(QP_OUT)
    print(f"{QP_OUT}: {len(qp_writer)} pages, {len(qp_toc)} questions, {sum(topic_marks.values())} marks")

    ms_writer.set_toc(ms_toc)
    ms_cover = ms_writer.new_page(pno=0, width=595, height=842)
    ms_cover.insert_textbox(
        pymupdf.Rect(50, 300, 545, 370), "Unit 7 and 8 Markscheme",
        fontsize=26, fontname="helv", align=1,
    )
    ms_cover.insert_textbox(
        pymupdf.Rect(50, 380, 545, 420),
        "Physics · Radioactivity and Particles (Unit 7) · Astrophysics (Unit 8)",
        fontsize=11, fontname="helv", align=1,
    )
    ms_cover.insert_textbox(
        pymupdf.Rect(50, 430, 545, 465), "78 questions · 660 marks",
        fontsize=11, fontname="helv", align=1,
    )
    ms_toc = [[lvl, t, pg + 1] for lvl, t, pg in ms_toc]
    ms_writer.set_toc(ms_toc)
    ms_writer.set_metadata({
        "title": "unit 7 and 8 markscheme",
        "subject": "Mark scheme for Physics Unit 7 & 8 Model Mock",
        "author": "Study Hub",
    })
    ms_writer.save(MS_OUT)
    print(f"{MS_OUT}: {len(ms_writer)} pages, {len(ms_toc)} questions")
    qp_writer.close()
    ms_writer.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
