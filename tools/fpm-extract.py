#!/usr/bin/env python3
"""Build the Further Pure Maths 180-mark model mock from past-paper questions.

  python tools/fpm-extract.py            build both PDFs
  python tools/fpm-extract.py --list     show the page ranges used

The 21 questions are grouped by topic (45 marks each: Logarithms, AP & GP,
Binomial, Quadratic). The question paper copies each question's full pages;
the mark scheme crops each question's scheme and notes band off its pages so
tables keep their layout and adjacent questions are left out.
"""
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path("subjects/further-pure-maths")
QP_OUT = ROOT / "selected-questions.pdf"
MS_OUT = ROOT / "selected-question-markschemes.pdf"

# (topic, paper prefix, question, marks, QP pages, MS pages), pages 1-based inclusive
QUESTIONS = [
    # Logarithms — 45 marks
    ("Logarithms", "2022_Jan_P1", 7, 8, (18, 19), (19, 20)),
    ("Logarithms", "2022_May-June_P2", 10, 5, (30, 31), (24, 25)),
    ("Logarithms", "2023_Nov_P1", 11, 8, (34, 36), (28, 32)),
    ("Logarithms", "2024_May-June_P1", 9, 9, (24, 27), (26, 27)),
    ("Logarithms", "2025_Nov_P2", 8, 8, (18, 19), (22, 23)),
    ("Logarithms", "2023_May-June_P2R", 10, 7, (28, 29), (27, 28)),
    # AP & GP — 45 marks
    ("AP & GP", "2024_Nov_P1", 2, 13, (6, 7), (9, 11)),
    ("AP & GP", "2024_May-June_P1R", 5, 11, (10, 13), (15, 16)),
    ("AP & GP", "2023_Nov_P2", 8, 10, (20, 21), (18, 19)),
    ("AP & GP", "2022_May-June_P2R", 3, 6, (8, 9), (9, 9)),
    ("AP & GP", "2022_May-June_P1R", 1, 5, (3, 3), (7, 8)),
    # Binomial — 45 marks
    ("Binomial", "2022_Jan_P1", 9, 11, (24, 27), (23, 24)),
    ("Binomial", "2022_May-June_P2R", 9, 9, (26, 29), (19, 20)),
    ("Binomial", "2025_May-June_P1", 6, 8, (18, 19), (17, 17)),
    ("Binomial", "2024_Nov_P1", 6, 12, (14, 17), (18, 19)),
    ("Binomial", "2024_May-June_P2R", 2, 5, (4, 5), (7, 7)),
    # Quadratic — 45 marks
    ("Quadratic", "2026_May_P1R", 3, 11, (6, 9), (10, 10)),
    ("Quadratic", "2023_May-June_P2", 11, 12, (34, 36), (30, 31)),
    ("Quadratic", "2022_Jan_P2R", 4, 10, (8, 11), (11, 12)),
    ("Quadratic", "2025_May-June_P1", 5, 8, (16, 17), (15, 16)),
    ("Quadratic", "2024_May-June_P2R", 1, 4, (3, 3), (5, 6)),
]

QP_TOTAL = re.compile(r"Total for Question\s+(\d+)\s+is\s+([\d.]+)\s+marks")
MS_TOTAL = re.compile(r"Total(?:\s+is)?\s+(\d+)\s+marks|Total\s+marks\s+(\d+)")


def title(prefix, n):
    date, code = prefix.rsplit("_", 1)
    return f"{date.replace('_', ' ')} · Paper {code[1:]} · Question {n}"


def check_start(page, n):
    """True if the page opens with question number n at the top-left of the body."""
    pat = re.compile(rf"^\s*{n}\s+\S")
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for ln in b["lines"]:
            if ln["bbox"][1] > 260 or ln["bbox"][0] > 100:
                continue
            if pat.match("".join(s["text"] for s in ln["spans"])):
                return True
    return False


def check_qp(doc, n, marks, a, b):
    """Return list of problems for the selected QP page range."""
    bad = []
    if not check_start(doc[a - 1], n):
        bad.append(f"p{a} does not open with Q{n}")
    totals = []
    for p in range(a - 1, b):
        for m in QP_TOTAL.finditer(doc[p].get_text()):
            totals.append((p + 1, int(m.group(1)), float(m.group(2))))
    if (b, n, float(marks)) not in totals:
        bad.append(f"no 'Total for Question {n} is {marks} marks' on p{b}")
    others = [t for t in totals if t[1] != n]
    if others:
        bad.append(f"other question totals in range: {others}")
    return bad


def ms_lines(page):
    """Content text lines on an MS page as (y0, y1, x0, text), excluding footer page numbers."""
    out = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for ln in b["lines"]:
            t = "".join(s["text"] for s in ln["spans"]).strip()
            if not t:
                continue
            x0, y0, x1, y1 = ln["bbox"]
            if y0 > 775 and t.isdigit():  # centred footer page number
                continue
            if y0 > 740 and x1 < 130 and t.isdigit():  # 2026 footer page number at left
                continue
            out.append((y0, y1, x0, t))
    return out


def ms_bands(doc, n, a, b):
    """[(page index, clip rect)] covering question n's mark scheme and notes."""
    out, total_pages = [], 0
    for p in range(a - 1, b):
        page = doc[p]
        lines = ms_lines(page)
        if not lines:
            continue
        top = min(y0 for y0, _, _, _ in lines)
        bottom = max(y1 for _, y1, _, _ in lines)
        if p == a - 1:
            heads = [y0 for y0, _, x0, t in lines if t == "Question" and x0 < 140]
            if not heads:
                return []
            top = min(heads)
        clip = pymupdf.Rect(0, max(top - 8, 8), page.rect.width,
                            min(bottom + 8, page.rect.height))
        out.append((p, clip))
    return out


def check_ms(doc, marks, a, b):
    text = " ".join(" ".join(doc[p].get_text() for p in range(a - 1, b)).split())
    got = {int(m.group(1) or m.group(2)) for m in MS_TOTAL.finditer(text)}
    return [] if got == {marks} else [f"MS totals {sorted(got)} != [{marks}]"]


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

    for topic, prefix, n, marks, qp_pages, ms_pages in QUESTIONS:
        topic_marks[topic] = topic_marks.get(topic, 0) + marks
        qa, qb = qp_pages
        ma, mb = ms_pages

        qpdf = ROOT / "past-papers" / f"{prefix}_QP.pdf"
        with pymupdf.open(qpdf) as doc:
            bad = check_qp(doc, n, marks, qa, qb)
            problems += [f"Q {prefix} Q{n}: {x}" for x in bad]
            hidden |= {v["name"] for v in doc.get_ocgs().values() if not v["on"]}
            start = len(qp_writer) + 1
            qp_writer.insert_pdf(doc, from_page=qa - 1, to_page=qb - 1)
            qp_toc.append([1, title(prefix, n), start])

        mpdf = ROOT / "mark-schemes" / f"{prefix}_MS.pdf"
        with pymupdf.open(mpdf) as doc:
            bad = check_ms(doc, marks, ma, mb)
            problems += [f"MS {prefix} Q{n}: {x}" for x in bad]
            bands = ms_bands(doc, n, ma, mb)
            if not bands:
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
            ms_toc.append([1, title(prefix, n), start])

        if listing:
            print(f"{topic:10s} {prefix:22s} Q{n:<2d} {marks:2d}m  "
                  f"QP p{qa}-{qb}  MS p{ma}-{mb}")

    if set(topic_marks.values()) != {45} or len(topic_marks) != 4:
        problems.append(f"topic totals not 45 each: {topic_marks}")

    for label, items in (("PROBLEM", problems),):
        if items:
            print(f"{label}: " + "; ".join(items))
    if problems:
        return 1
    if listing:
        return 0

    qp_writer.set_toc(qp_toc)
    apply_hidden_layers(qp_writer, hidden)
    QP_OUT.parent.mkdir(parents=True, exist_ok=True)
    qp_writer.save(QP_OUT)
    print(f"{QP_OUT}: {len(qp_writer)} pages, {len(qp_toc)} questions, 180 marks")

    ms_writer.set_toc(ms_toc)
    ms_writer.save(MS_OUT)
    print(f"{MS_OUT}: {len(ms_writer)} pages, {len(ms_toc)} questions")
    qp_writer.close()
    ms_writer.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
