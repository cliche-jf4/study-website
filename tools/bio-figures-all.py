"""All figures of the Biology material in one chapter-sorted PDF.

Part A: figures of chapters 1-9 of the scanned Edexcel IGCSE Biology student
book  - found from the cached OCR text (captions like "Figure 1.2 ..."), cut
out of the page scan and labelled with their caption.
Part B: diagrams of chapters 1-8 of the handwritten notes - reused from the
notebook diagram extractor (bio-diagrams.py) and its manifest.

Usage:
    python tools/bio-figures-all.py            # build the PDF
    python tools/bio-figures-all.py --dump     # only write the manifest json
"""
import importlib.util
import json
import os
import re
import sys
from collections import Counter

import cv2
import numpy as np
import pymupdf as fitz

HERE = os.path.dirname(os.path.abspath(__file__))
BOOK = (r"C:\Users\farza\Documents\ilide.info-edexcel-igcse-9-1-biology-"
        r"student-book-pr_d6e1940b52d70244f9548f81aa9cf531.pdf")
WORK = r"D:\biology\notes\work"
OCR = os.path.join(WORK, "book_ocr.json")
NOTES_MANIFEST = r"D:\studywebsite\subjects\biology\diagrams-by-chapter.json"
OUT_PDF = r"D:\studywebsite\subjects\biology\figures-by-chapter.pdf"
MANIFEST = r"D:\studywebsite\subjects\biology\figures-by-chapter.json"

# printed pages where chapters 1-10 start (from the book's course structure)
CHAPTER_PAGES = {1: 3, 2: 25, 3: 39, 4: 52, 5: 70, 6: 84, 7: 98, 8: 104, 9: 118, 10: 135}
CHAPTER_TITLES = {
    1: "Life processes", 2: "The variety of living organisms",
    3: "Breathing and gas exchange", 4: "Food and digestion",
    5: "Blood and circulation", 6: "Coordination",
    7: "Chemical coordination", 8: "Homeostasis and excretion",
    9: "Reproduction in humans",
}
CAPTION = re.compile(r"^\s*(?:[\u25b2\u25b3\u25b4>]\s*)?fig(?:ure)?\.?\s*(\d+)(?:[.\-]\d+)*", re.I)
BODY_MIN = 25


def load_ocr():
    return json.load(open(OCR, encoding="utf-8"))


def box_xy(box):
    xs = [p[0] for p in box]
    ys = [p[1] for p in box]
    return min(xs), min(ys), max(xs), max(ys)


def letters(s):
    return re.sub(r"[^A-Z]", "", s.upper())


def line_height(ln):
    x0, y0, x1, y1 = box_xy(ln["box"])
    return y1 - y0


def title_score(page, title):
    """How well a page reads as the opener of a chapter with this title."""
    want = letters(title)
    best = 0.0
    hs = sorted((line_height(l) for l in page["lines"]), reverse=True)
    tallest = hs[0] if hs else 1
    for ln in page["lines"]:
        have = letters(ln["t"])
        if not have or not want:
            continue
        common = sum(1 for ch in set(want) if ch in have)
        cover = common / float(len(set(want)))          # title letters present
        size = line_height(ln) / float(tallest)         # is it a heading-sized line
        best = max(best, cover * (0.6 + 0.4 * size))
    return best


def printed_number(page):
    """The printed page number at the top of a page: a bare number in the top right."""
    for ln in page["lines"]:
        x0, y0, x1, y1 = box_xy(ln["box"])
        if y0 < 0.06 * page["h"] and x0 > 0.8 * page["w"] and re.fullmatch(r"\d{1,3}", ln["t"].strip()):
            return int(ln["t"].strip())
    return None


def title_score(page, title):
    """1.0 when a line spells the whole chapter title, weighted by how big it is."""
    want = letters(title)
    hs = sorted((line_height(l) for l in page["lines"]), reverse=True)
    tallest = hs[0] if hs else 1
    best = 0.0
    for ln in page["lines"]:
        have = letters(ln["t"])
        if not have:
            continue
        rel = line_height(ln) / float(tallest)
        if want in have:
            best = max(best, 1.0 + 2.0 * rel)
        elif len(have) >= 0.75 * len(want) and have in want:
            best = max(best, 0.5 + 0.8 * rel)
    return best


def page_chapters(ocr, last_chapter=9):
    """{scanned page: chapter} for the pages of chapters 1..last_chapter."""
    votes = Counter()
    for k, page in ocr.items():
        n = printed_number(page)
        if n:
            votes[int(k) - n] += 1
    off = votes.most_common(1)[0][0] if votes else 9
    starts = {}
    for ch in range(1, last_chapter + 2):
        guess = CHAPTER_PAGES[ch] + off
        best, best_s = guess, -9.0
        for cand in range(guess - 3, guess + 4):
            page = ocr.get(str(cand))
            if not page:
                continue
            s = title_score(page, CHAPTER_TITLES.get(ch, "")) - 0.02 * abs(cand - guess)
            n = printed_number(page)
            if n is not None and cand - n != off:
                s -= 0.8                              # the printed number disagrees
            if s > best_s:
                best, best_s = cand, s
        starts[ch] = best
    out = {}
    for k in ocr:
        p = int(k)
        if starts[1] <= p < starts[last_chapter + 1]:
            out[p] = max(c for c in starts if c <= last_chapter and starts[c] <= p)
    return out, off, starts


def figure_captions(page):
    """OCR lines of one page that start a figure caption: [(text, box)]."""
    out = []
    lines = sorted(page["lines"], key=lambda l: box_xy(l["box"])[1])
    for i, ln in enumerate(lines):
        if not CAPTION.match(ln["t"]):
            continue
        x0, y0, x1, y1 = box_xy(ln["box"])
        text = ln["t"].strip()
        for nxt in lines[i + 1:i + 3]:
            nx0, ny0, nx1, ny1 = box_xy(nxt["box"])
            if 0 <= ny0 - y1 < 34 and abs(nx0 - x0) < 60 and not CAPTION.match(nxt["t"]) \
                    and not re.match(r"^\d+\s*$", nxt["t"]):
                text += " " + nxt["t"].strip()
                x1, y1 = max(x1, nx1), ny1
            else:
                break
        out.append((re.sub(r"\s+", " ", re.sub(r"^(\s*(?:[\u25b2\u25b3\u25b4>]\s*)?fig(?:ure)?\.?)\s*", r"\1 ", text, flags=re.I)).strip(), (x0, y0, x1, y1)))
    return out


def body_like(t, b, col_width):
    """A real body-text line: spans most of its column. Figure labels are short."""
    return len(t.strip()) >= 12 and (b[2] - b[0]) > 0.55 * col_width


def figure_region(page, cap_box, prev_caption_bottom):
    """Candidate page bands that hold the drawing a caption belongs to:
    the column strip above the caption first, then the one below it."""
    W, H = page["w"], page["h"]
    lines = [(box_xy(ln["box"]), ln["t"]) for ln in page["lines"]]
    cx0, cy0, cx1, cy1 = cap_box
    mid = W / 2.0

    lefts = [b[0] for b, _ in lines if b[2] < mid + 40]
    rights = [b[2] for b, _ in lines if b[0] > mid - 40]
    left_edge = min(lefts) if lefts else 0.06 * W
    right_edge = max(rights) if rights else 0.94 * W
    if cx0 < mid - 60 and cx1 > mid + 60:
        rx0, rx1, col_lines = left_edge, right_edge, lines
    elif cx0 >= mid - 60:
        rx0, rx1 = mid + 6, right_edge
        col_lines = [(b, t) for b, t in lines if b[2] > mid - 20]
    else:
        rx0, rx1 = left_edge, mid - 6
        col_lines = [(b, t) for b, t in lines if b[0] < mid + 20]

    out = []
    colw = rx1 - rx0
    upper = max(prev_caption_bottom + 3, cy0 - 0.55 * H, 0)
    for (b, t) in col_lines:
        if b[3] < cy0 - 2 and b[3] > upper and body_like(t, b, colw):
            upper = b[3]
    if cy0 - 1 - upper >= 40:
        out.append((int(rx0), int(upper), int(rx1), int(cy0 - 1)))

    lower = min(cy1 + 2 + 0.55 * H, H)
    for (b, t) in col_lines:
        if b[1] > cy1 + 2 and b[1] < lower and body_like(t, b, colw):
            lower = b[1]
    if lower - (cy1 + 1) >= 40:
        out.append((int(rx0), int(cy1 + 1), int(rx1), int(lower)))
    return out


def trim_ink(img, region):
    """Tighten a region to the ink it contains; None when it holds no real figure."""
    x0, y0, x1, y1 = region
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(img.shape[1], x1), min(img.shape[0], y1)
    sub = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    ink = (sub < 200).astype(np.uint8)
    rows = np.where(ink.sum(axis=1) >= max(3, int(0.004 * ink.shape[1])))[0]
    cols = np.where(ink.sum(axis=0) >= max(3, int(0.004 * ink.shape[0])))[0]
    if len(rows) < 5 or len(cols) < 10:
        return None
    ry0, ry1, rx0, rx1 = rows[0], rows[-1], cols[0], cols[-1]
    frac = ink[ry0:ry1 + 1, rx0:rx1 + 1].mean()
    if (ry1 - ry0) < 50 or (rx1 - rx0) < 90 or frac < 0.02:
        return None
    if (ry1 - ry0) > 0.6 * img.shape[0]:
        return None                                  # ran away: nearly a whole page
    return [x0 + rx0 - 6, y0 + ry0 - 6, x0 + rx1 + 6, y0 + ry1 + 6]


def book_image(doc, pno):
    """The scanned page rendered at the OCR dpi, so OCR boxes index it directly."""
    pix = doc[pno - 1].get_pixmap(dpi=150)
    img = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)
    return cv2.cvtColor(img, cv2.COLOR_RGB2BGR) if pix.n == 3 else cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)


def book_rows(ocr, doc):
    chapters, off, starts = page_chapters(ocr)
    print("page offset", off, "chapter starts", dict(sorted(starts.items())))
    rows = []
    for pno in sorted(chapters):
        chapter = chapters[pno]
        page = ocr[str(pno)]
        img = None
        caps = figure_captions(page)
        prev_caption_bottom = 0
        for text, cap_box in caps:
            regions = figure_region(page, cap_box, prev_caption_bottom)
            prev_caption_bottom = cap_box[3]
            if not regions:
                continue
            if img is None:
                img = book_image(doc, pno)
            box = None
            for region in regions:
                box = trim_ink(img, region)
                if box:
                    break
            if not box:
                continue
            # junk: a crop that is really just a block of written text
            mask = np.zeros((page["h"], page["w"]), np.uint8)
            for ln in page["lines"]:
                lx0, ly0, lx1, ly1 = box_xy(ln["box"])
                cv2.rectangle(mask, (lx0 - 3, ly0 - 2), (lx1 + 3, ly1 + 2), 1, -1)
            text_frac = mask[box[1]:box[3], box[0]:box[2]].mean()
            if text_frac > 0.8:
                continue
            rows.append(dict(source="book", chapter=int(chapter), page=int(pno),
                             box=[int(v) for v in box], caption=text,
                             chapter_name=CHAPTER_TITLES[chapter]))
    return rows


def notes_rows():
    rows = json.load(open(NOTES_MANIFEST, encoding="utf-8"))
    return [dict(source="notes", chapter=r["chapter"], page=r["page"], box=r["box"],
                 caption=r["desc"], file=r["file"], chapter_name=r["chapter_name"])
            for r in rows if r["chapter"] <= 8]


def page_image(path, pno):
    doc = fitz.open(path)
    return bio.native_image(doc, doc[pno - 1])


def norm(c):
    lo, hi = np.percentile(cv2.cvtColor(c, cv2.COLOR_BGR2GRAY), (3, 72))
    return np.clip((c.astype(np.float32) - lo) * (255.0 / max(24.0, hi - lo)), 0, 255).astype(np.uint8)


def pack_pages(items):
    """Lay figures out on A4 pages: up to two columns x two rows, each with a caption."""
    A4 = fitz.paper_rect("a4")
    margin = 30
    out = fitz.open()
    toc = []
    page = None
    slot = 0
    cells = [(margin, 70, (A4.width - 2 * margin) / 2, (A4.height - 90) / 2),
             (margin + (A4.width - 2 * margin) / 2, 70, (A4.width - 2 * margin) / 2, (A4.height - 90) / 2),
             (margin, 70 + (A4.height - 90) / 2, (A4.width - 2 * margin) / 2, (A4.height - 90) / 2),
             (margin + (A4.width - 2 * margin) / 2, 70 + (A4.height - 90) / 2, (A4.width - 2 * margin) / 2, (A4.height - 90) / 2)]
    part = None
    chapter_seen = None
    for it in items:
        if slot % 4 == 0:
            page = out.new_page(width=A4.width, height=A4.height)
            slot = 0
        cx, cy, cw, chh = cells[slot]
        slot += 1
        if it["part"] != part:
            part = it["part"]
            toc.append([1, part, out.page_count])
            chapter_seen = None
        if it["chapter"] != chapter_seen:
            chapter_seen = it["chapter"]
            toc.append([2, "Ch %d - %s" % (it["chapter"], it["chapter_name"]), out.page_count])
        toc.append([3, it["caption"][:80], out.page_count])

        c = it["img"]
        h, w = c.shape[:2]
        cap_lines = []
        size = 8.2
        line = ""
        for word in it["caption"].split():
            trial = (line + " " + word).strip()
            if fitz.get_text_length(trial, fontname="helv", fontsize=size) <= cw - 4:
                line = trial
            else:
                cap_lines.append(line)
                line = word
            if len(cap_lines) >= 3:
                break
        if line and len(cap_lines) < 3:
            cap_lines.append(line)
        cap_h = 7 + 10 * len(cap_lines)
        scale = min((cw - 2) / w, (chh - cap_h - 6) / h, 2.2)
        iw, ih = w * scale, h * scale
        ok, buf = cv2.imencode(".jpg", c, [cv2.IMWRITE_JPEG_QUALITY, 88])
        page.insert_image(fitz.Rect(cx, cy, cx + iw, cy + ih), stream=buf.tobytes())
        yy = cy + ih + 10
        for ln in cap_lines:
            page.insert_text((cx, yy), ln, fontsize=size, fontname="helv", color=(0.1, 0.1, 0.12))
            yy += 10
        page.insert_text((cx, yy), it["tag"], fontsize=7.2, fontname="helv", color=(0.45, 0.45, 0.5))
    out.set_toc(toc)
    return out


def build(dump_only=False):
    ocr = load_ocr()
    doc = fitz.open(BOOK)
    book = book_rows(ocr, doc)
    notes = notes_rows()
    per = Counter(r["chapter"] for r in book)
    print("book figures:", len(book), "| per chapter:", dict(sorted(per.items())))
    print("note diagrams:", len(notes))
    json.dump(book + notes, open(MANIFEST, "w", encoding="utf-8"), indent=1)
    if dump_only:
        return

    items = []
    for r in book:
        img = book_image(doc, r["page"])[r["box"][1]:r["box"][3], r["box"][0]:r["box"][2]]
        if img.size == 0 or img.shape[0] < 10 or img.shape[1] < 10:
            continue
        items.append(dict(part="Student book - chapters 1-9", chapter=r["chapter"],
                          chapter_name=r["chapter_name"], caption=r["caption"],
                          tag="Student book p.%d" % r["page"], img=img))
    for r in notes:
        img = page_image(r["file"], r["page"])[r["box"][1]:r["box"][3], r["box"][0]:r["box"][2]]
        if img.size == 0 or img.shape[0] < 10 or img.shape[1] < 10:
            continue
        items.append(dict(part="Notes - chapters 1-8", chapter=r["chapter"],
                          chapter_name=r["chapter_name"], caption=r["caption"],
                          tag="Notes p.%d" % r["page"], img=norm(img)))
    out = pack_pages(items)
    out.save(OUT_PDF, garbage=3, deflate=True)
    print("pages %d -> %s" % (out.page_count, OUT_PDF))


def _load_notes_tool():
    spec = importlib.util.spec_from_file_location("bio", os.path.join(HERE, "bio-diagrams.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


bio = _load_notes_tool()

if __name__ == "__main__":
    build("--dump" in sys.argv)
