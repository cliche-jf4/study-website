#!/usr/bin/env python3
"""Cut selected questions out of Edexcel IGCSE Biology question papers.

  python tools/qp-extract.py            build the PDF
  python tools/qp-extract.py --list     show the page range found for each question

A question ends on the page carrying "(Total for Question N" and starts on the
page after the previous question's last page, so the page ranges need no layout
guessing. Any question number missing from its paper is reported, not skipped.
"""
import re
import sys
from pathlib import Path

import pymupdf

PAPERS = Path("subjects/biology/past-papers")
OUT = Path("subjects/biology/selected-questions.pdf")

# session -> paper -> question numbers, in the order they should appear
SELECTED = {
    "JUNE-26": {"P1": [1, 2, 4, 5, 6, 7], "P2": [4, 5]},
    "OCT 25": {"P1": [1, 2, 4, 7], "P2": [3, 4]},
    "MAY 25": {"P1": [1, 2, 7], "P2": [2, 3], "P1R": [1, 2, 3, 4, 5, 6], "P2R": [2, 6]},
    "OCT 24": {"P1": [2, 3, 4, 5, 8, 10], "P2": [1, 2, 3, 4]},
    "JUNE 24": {"P1": [4, 7, 10], "P2": [3, 4, 6], "P1R": [1, 3, 4, 6, 7], "P2R": [2, 3]},
    "OCT 23": {"P1": [2, 3, 4, 6, 8], "P2": [2, 3, 6]},
    "JUNE 23": {"P1": [1, 3, 4, 5, 7], "P1R": [1, 2, 5, 7, 10], "P2": [3, 5], "P2R": [3, 6]},
    "JAN 23": {"P1": [2, 3, 6, 10], "P2": [1, 2, 4], "P1R": [1, 4, 6, 9], "P2R": [2, 5, 6]},
    "JUNE 22": {"P1": [1, 3, 6, 7], "P2": [4, 5]},
    "JAN 22": {"P1": [1], "P1R": [2, 4, 10], "P2": [2, 5], "P2R": [2, 6]},
    "OCT 21": {"P1": [2, 4, 6, 8, 11], "P2": [1, 3, 5, 7]},
    "JUNE 21": {"P1": [1, 2, 8, 9, 10], "P2": [1, 2, 6]},
    "JAN 21": {"P1": [1, 3, 6, 10, 11], "P2": [2]},
}

# session label -> file name prefix
FILES = {
    "JUNE-26": "2026_June", "OCT 25": "2025_Nov", "MAY 25": "2025_May",
    "OCT 24": "2024_Nov", "JUNE 24": "2024_May-June", "OCT 23": "2023_Nov",
    "JUNE 23": "2023_May-June", "JAN 23": "2023_Jan", "JUNE 22": "2022_May-June",
    "JAN 22": "2022_Jan", "OCT 21": "2021_Nov", "JUNE 21": "2021_May-June",
    "JAN 21": "2021_Jan",
}

# file suffix -> the paper name printed on the booklet
LABEL = {"P1": "1B", "P2": "2B", "P1R": "1BR", "P2R": "2BR"}

TOTAL = re.compile(r"Total for Question\s+(\d+)")


def is_blank(page):
    t = page.get_text().strip()
    return "BLANK PAGE" in t and len(t) < 400


def ranges(doc):
    """question number -> (first page index, last page index), 0-based."""
    ends = {}
    for i, page in enumerate(doc):
        for m in TOTAL.finditer(page.get_text()):
            ends.setdefault(int(m.group(1)), i)
    out, prev = {}, 1  # page 0 is the cover, question 1 starts after it
    for n in sorted(ends):
        start = prev
        while start < ends[n] and is_blank(doc[start]):
            start += 1
        out[n] = (start, ends[n])
        prev = ends[n] + 1
    return out


def apply_hidden_layers(doc, names):
    """Re-hide optional-content layers that were off in the source.

    insert_pdf drops the source's /OCProperties, so MuPDF draws every layer on —
    Edexcel papers carry the pre-press OMR answer grid that way (red graph paper
    covering the page). Names are matched; pages without layers are untouched.
    """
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


def main():
    listing = "--list" in sys.argv
    writer = pymupdf.open()
    toc, missing, wrong = [], [], []
    hidden = set()

    for session, papers in SELECTED.items():
        for paper, numbers in papers.items():
            src = PAPERS / f"{FILES[session]}_{paper}_QP.pdf"
            doc = pymupdf.open(src)
            hidden |= {i["name"] for i in doc.get_ocgs().values() if not i["on"]}
            found = ranges(doc)
            for n in numbers:
                if n not in found:
                    missing.append(f"{session} {paper} Q{n}")
                    continue
                a, b = found[n]
                if not check_start(doc[a], n):
                    wrong.append(f"{session} {paper} Q{n} starts p{a+1}")
                if listing:
                    print(f"{session:8s} {paper:3s} Q{n:<2d} pages {a+1}-{b+1}")
                writer.insert_pdf(doc, from_page=a, to_page=b)
                toc.append([1, f"{session} · Paper {LABEL[paper]} · Question {n}", len(writer) - (b - a)])
            doc.close()

    if missing:
        print("NOT FOUND: " + ", ".join(missing))
    if wrong:
        print("SUSPECT RANGE: " + ", ".join(wrong))
    if missing or wrong:
        return 1
    if listing:
        return 0

    writer.set_toc(toc)
    apply_hidden_layers(writer, hidden)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    writer.save(OUT)
    print(f"{OUT}: {len(writer)} pages, {len(toc)} questions")
    writer.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
