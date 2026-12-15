"""Collect the 5-star and 7-star sections of the handwritten Biology notes.

The notebook marks sections with hand-drawn stars; the transcription recorded
them as standalone runs of asterisks ("*****" = 5 stars, "*******" = 7 stars).
This tool keeps every chapter 1-8 page carrying an exact 5-star or 7-star run
and rebuilds those pages as one PDF, in chapter order, with bookmarks.

Usage:
    python tools/bio-stars.py
"""
import json
import os
import re

import cv2
import numpy as np
import pymupdf as fitz

SRC = r"D:\biology\notes\pics wala"
WORK = r"D:\biology\notes\work"
OUT_PDF = r"D:\studywebsite\subjects\biology\5star-7star-sections.pdf"
MANIFEST = r"D:\studywebsite\subjects\biology\5star-7star-sections.json"

STARS = {5: "5star", 7: "7star"}   # exact asterisk counts that count as a section mark
WIDTH = 595                       # pt; page height follows the photo's aspect ratio


def chapters():
    out = []
    for f in sorted(os.listdir(SRC)):
        m = re.match(r"Chapter (\d+)\s*-\s*(.+)\.pdf$", f)
        if f.lower().endswith(".pdf") and m:
            out.append((int(m.group(1)), m.group(2).strip(), os.path.join(SRC, f)))
    return out


def transcript(num):
    p = os.path.join(WORK, "transcripts_ch%02d.json" % num)
    if not os.path.exists(p):
        return []
    return json.load(open(p, encoding="utf-8"))["pages"]


def star_runs(pages):
    """{page number: [asterisk counts]} for every standalone asterisk run."""
    out = {}
    for i, pg in enumerate(pages):
        for it in pg["items"]:
            t = it["t"].strip()
            if re.fullmatch(r"\*+", t):
                out.setdefault(i + 1, []).append(t.count("*"))
    return out


def native_image(doc, page):
    imgs = page.get_images(full=True)
    if imgs:
        raw = doc.extract_image(imgs[0][0])
        return cv2.imdecode(np.frombuffer(raw["image"], np.uint8), cv2.IMREAD_COLOR)
    pix = page.get_pixmap(dpi=150)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)
    return cv2.cvtColor(a, cv2.COLOR_RGB2BGR) if pix.n == 3 else cv2.cvtColor(a, cv2.COLOR_GRAY2BGR)


def build():
    picked = []                      # (chapter, title, page number, sorted marks)
    for num, name, path in chapters():
        if num > 8:
            continue
        runs = star_runs(transcript(num))
        for pno in sorted(runs):
            marks = sorted(c for c in runs[pno] if c in STARS)
            if marks:
                picked.append((num, name, pno, marks))
    if not picked:
        raise SystemExit("no 5-star or 7-star runs found")

    out = fitz.open()
    A4 = fitz.paper_rect("a4")
    cover = out.new_page(width=A4.width, height=A4.height)
    y = 90
    cover.insert_text((56, y), "Biology Notes", fontsize=30, fontname="hebo")
    y += 38
    cover.insert_text((56, y), "5-star and 7-star sections", fontsize=20, fontname="helv",
                      color=(0.35, 0.35, 0.4))
    y += 28
    lines = ["Chapters 1-8 of the handwritten notebook, every page marked",
             "***** (5 stars) or ******* (7 stars)."]
    for line in lines:
        cover.insert_text((56, y), line, fontsize=10.5, fontname="helv", color=(0.4, 0.4, 0.45))
        y += 16
    y += 14
    cols = [(56, "chapter"), (300, "page"), (356, "marks")]
    for x, h in cols:
        cover.insert_text((x, y), h, fontsize=8.5, fontname="hebo", color=(0.25, 0.42, 0.28))
    y += 6
    cover.draw_line(fitz.Point(56, y), fitz.Point(A4.width - 56, y), color=(0.2, 0.2, 0.25), width=0.8)
    y += 14
    for num, name, pno, marks in picked:
        if y > A4.height - 70:        # one cover is plenty; the rest is bookmarked
            break
        cover.insert_text((56, y), "Ch %02d - %s" % (num, name[:38]), fontsize=9, fontname="helv")
        cover.insert_text((300, y), "p%d" % pno, fontsize=9, fontname="helv")
        cover.insert_text((356, y), ", ".join("%d stars" % m for m in marks), fontsize=9, fontname="helv")
        y += 13

    toc = [[1, "5star / 7star sections", 1]]
    last_chapter = None
    for num, name, pno, marks in picked:
        path = next(p for n, _, p in chapters() if n == num)
        doc = fitz.open(path)
        img = native_image(doc, doc[pno - 1])
        h, w = img.shape[:2]
        page = out.new_page(width=WIDTH, height=round(WIDTH * h / w, 1))
        ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 90])
        page.insert_image(page.rect, stream=buf.tobytes())
        label = "%s x%d" % (STARS[marks[-1]], marks.count(marks[-1])) if len(marks) == 1 \
            else " + ".join("%s" % STARS.get(m, "%d stars" % m) for m in marks)
        if num != last_chapter:
            toc.append([1, "Ch %02d - %s" % (num, name), out.page_count])
            last_chapter = num
        toc.append([2, "Page %d (%s)" % (pno, label), out.page_count])
        print("ch%02d p%-3d %s" % (num, pno, label))

    out.set_toc(toc)
    out.save(OUT_PDF, garbage=3, deflate=True)
    json.dump([{"chapter": n, "title": t, "page": p, "marks": m} for n, t, p, m in picked],
              open(MANIFEST, "w", encoding="utf-8"), indent=1)
    print("pages %d -> %s" % (out.page_count, OUT_PDF))
    return out.page_count


if __name__ == "__main__":
    build()
