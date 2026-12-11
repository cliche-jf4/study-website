"""Turn the selected-question papers and their mark schemes into one revision PDF:
each question's wording plus the examiner's answer points, grouped by paper.

Usage:
    python tools/bio-revision-notes.py
"""
import os
import re

import pymupdf as fitz

HERE = r"D:\studywebsite\subjects\biology"
QUESTIONS = os.path.join(HERE, "selected-questions.pdf")
MARKS = os.path.join(HERE, "selected-question-markschemes.pdf")
OUT = os.path.join(HERE, "revision-notes.pdf")

MARGIN = 42
BODY = 9.6
LEAD = 1.38

NOISE = re.compile(
    r"^(do not write in this area.*|turn over|answer all questions\.?|"
    r"some questions must be answered with a cross.*|and then mark your new answer.*|"
    r"if you change your mind about an.*|answer, put a line through the box.*|"
    r"blank|\(?total for (question|paper).*|total for paper.*|\*?p\d+[a-z]\d+\*?|"
    r"\[\s*source.*\]|©.*|.*shutterstock.*|.*alamy.*|.*getty.*)$", re.I)
DOTS = re.compile(r"^[.\s]*$")
QNUM = re.compile(r"^\d+(\s*\(\s*[a-z]{1,3}\s*\))?(\s*\(\s*[ivx]{1,5}\s*\))?$")
GUIDE = re.compile(r"^(allow|not|ignore|accept|do not accept|ecf|either|or\b|both|any|reject)", re.I)


def read_pages(doc, start, end):
    return "".join(doc[p].get_text() for p in range(start, end))


def question_text(doc, start, end):
    """Question wording with the exam-paper furniture and answer lines removed."""
    lines = []
    for raw in read_pages(doc, start, end).splitlines():
        t = raw.replace("\t", " ").strip()
        if not t or DOTS.match(t) or NOISE.match(t):
            continue
        if re.fullmatch(r"\d{1,3}", t):                 # page number
            continue
        if re.fullmatch(r"[A-Z]", t) and len(t) == 1:   # diagram label letters
            continue
        lines.append(re.sub(r"\s{2,}", " ", t))
    return lines


def mark_scheme(doc, start, end):
    """(question part, raw answer text) pairs from the mark-scheme tables."""
    out = []
    for pno in range(start, end):
        page = doc[pno]
        rows = []
        for tab in page.find_tables().tables:
            rows.extend(tab.extract())
        for row in rows:
            cells = [(c or "").strip() for c in row]
            if not any(cells):
                continue
            if any("Question" in c for c in cells) or any(c == "Number" for c in cells):
                continue                                 # header row
            num = next((c for c in cells if QNUM.match(c.replace("\n", ""))), None)
            if not num:
                continue
            num = num.replace("\n", "").strip()
            body = [c for c in cells
                    if c and c != num and not re.fullmatch(r"\d{1,2}", c)]
            out.append((num, "\n".join(body)))
    return out


def clean_points(raw):
    """Answer cell -> short revision bullets."""
    raw = raw.rstrip()
    chunks = re.split(r"[•·]", raw) if re.search(r"[•·]", raw) else raw.split("\n")
    pts = []
    for ch in chunks:
        ch = re.sub(r"\s{2,}", " ", ch.replace("\n", " ")).strip()
        ch = re.sub(r"\s*\(\d\)\s*$", "", ch)           # trailing (1) mark markers
        ch = ch.strip("-–—* ").strip()
        if len(ch) < 2:
            continue
        if re.match(r"^(an answer that|an explanation that|a description that|"
                    r"a suggestion that|a statement that|a comparison that|list rule)", ch, re.I):
            continue
        if re.search(r"\bis not correct as\b", ch, re.I):
            continue
        if re.match(r"^(not|do not accept|ignore|reject|ecf)\b", ch, re.I):
            continue
        if pts and (ch[0].islower() or ch.startswith(("/", "or ", "either ", "and ", "="))):
            pts[-1] = pts[-1].rstrip(" .,") + " " + ch
        else:
            pts.append(ch)
    return pts


def wrap(text, size, width, font="helv"):
    words, line, out = text.split(), "", []
    for w in words:
        trial = (line + " " + w).strip()
        if fitz.get_text_length(trial, fontname=font, fontsize=size) <= width:
            line = trial
        else:
            if line:
                out.append(line)
            line = w
    if line:
        out.append(line)
    return out or [""]


def build():
    qdoc = fitz.open(QUESTIONS)
    mdoc = fitz.open(MARKS)
    toc = qdoc.get_toc()
    if len(toc) != len(mdoc.get_toc()):
        raise SystemExit("question and mark-scheme bookmarks do not line up")

    out = fitz.open()
    A4 = fitz.paper_rect("a4")
    W = A4.width - 2 * MARGIN
    page = out.new_page(width=A4.width, height=A4.height)
    y = MARGIN
    toc_out = []
    section = None

    def newpage():
        nonlocal page, y
        page = out.new_page(width=A4.width, height=A4.height)
        y = MARGIN

    def room(need):
        if y + need > A4.height - MARGIN:
            newpage()

    # cover
    page.insert_text((MARGIN, 150), "Biology", fontsize=34, fontname="hebo")
    page.insert_text((MARGIN, 190), "Revision Notes", fontsize=26, fontname="helv",
                     color=(0.35, 0.35, 0.4))
    page.insert_text((MARGIN, 232), "Selected exam questions with the examiner's answer points",
                     fontsize=11, color=(0.4, 0.4, 0.45))
    newpage()

    for i, entry in enumerate(toc):
        title = entry[1]
        start = entry[2] - 1
        end = toc[i + 1][2] - 1 if i + 1 < len(toc) else qdoc.page_count
        sent = mdoc.get_toc()[i][2] - 1
        mend = mdoc.get_toc()[i + 1][2] - 1 if i + 1 < len(mdoc.get_toc()) else mdoc.page_count

        head, qref = title.split(" · Question ")
        if head != section:
            section = head
            room(120)
            page.insert_text((MARGIN, y + 14), head, fontsize=15, fontname="hebo")
            y += 26
            page.draw_line(fitz.Point(MARGIN, y), fitz.Point(A4.width - MARGIN, y),
                           color=(0.2, 0.2, 0.25), width=1.1)
            y += 16
            toc_out.append([1, head, out.page_count])

        room(60)
        toc_out.append([2, "Question " + qref, out.page_count])
        page.insert_text((MARGIN, y + 11), "Question " + qref, fontsize=12, fontname="hebo")
        y += 19

        for line in question_text(qdoc, start, end):
            for piece in wrap(line, BODY, W):
                room(BODY * LEAD + 2)
                page.insert_text((MARGIN, y + BODY), piece, fontsize=BODY, fontname="helv",
                                 color=(0.32, 0.32, 0.37))
                y += BODY * LEAD
        y += 4

        points = mark_scheme(mdoc, sent, mend)
        if points:
            room(14)
            page.insert_text((MARGIN, y + 8), "Answer points", fontsize=8,
                             fontname="hebo", color=(0.25, 0.42, 0.28))
            y += 13
            for num, body in points:
                pts = clean_points(body)
                if not pts:
                    continue
                for k, p in enumerate(pts):
                    label = num if k == 0 else ""
                    indent = 46
                    for piece in wrap(p, BODY, W - indent):
                        if k == 0 and piece is not None and label:
                            pass
                        room(BODY * LEAD + 2)
                        if k == 0:
                            page.insert_text((MARGIN, y + BODY), label, fontsize=8,
                                             fontname="hebo", color=(0.45, 0.45, 0.5))
                        page.insert_text((MARGIN + indent, y + BODY), piece, fontsize=BODY,
                                         fontname="helv")
                        y += BODY * LEAD
                y += 2
        y += 12
        page.draw_line(fitz.Point(MARGIN, y), fitz.Point(A4.width - MARGIN, y),
                       color=(0.85, 0.85, 0.88), width=0.6)
        y += 12

    # a light footer on every page
    for p in out:
        p.insert_text((A4.width - MARGIN - 60, A4.height - 22),
                      "Biology revision", fontsize=7.5, fontname="helv", color=(0.62, 0.62, 0.66))

    out.set_toc(toc_out)
    out.save(OUT, garbage=3, deflate=True)
    print("pages %d -> %s" % (out.page_count, OUT))
    return out.page_count


if __name__ == "__main__":
    build()
