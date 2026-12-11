"""Cut the diagrams out of the handwritten Biology notes and rebuild them as one
chapter-sorted PDF with a caption above each figure.

Usage:
    python tools/bio-diagrams.py            # build every chapter
    python tools/bio-diagrams.py --dump     # only write the figure manifest json
"""
import json
import os
import re
import sys

import cv2
import numpy as np
import pymupdf as fitz

SRC = r"D:\biology\notes\pics wala"
WORK = r"D:\biology\notes\work"
OUT_PDF = r"D:\studywebsite\subjects\biology\diagrams-by-chapter.pdf"
MANIFEST = r"D:\studywebsite\subjects\biology\diagrams-by-chapter.json"

ANCHOR = re.compile(r"^\s*\[?\s*(fig|figure|diagram|drawing|sketch|graph|chart)\b"
                    r"|^(?=.{1,62}$).*\b(fig|figure|diagram|drawing|sketch)\b", re.I)
PROSE_MIN = 28

# pages where a figure is drawn with no caption at all (hand-copied Punnett squares),
# boxes as fractions of page width/height
EXTRA = {
    (17, 3): [(0.245, 0.020, 0.735, 0.250, "Punnett square - tall pea x tall pea (Tt x Tt)"),
              (0.150, 0.645, 0.660, 0.845, "Punnett square - tall pea x dwarf pea (Tt x tt)")],
    (17, 5): [(0.270, 0.385, 0.630, 0.525, "Punnett square - sex determination (xx x xy)")],
}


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


def native_image(doc, page):
    imgs = page.get_images(full=True)
    if imgs:
        try:
            raw = doc.extract_image(imgs[0][0])
            img = cv2.imdecode(np.frombuffer(raw["image"], np.uint8), cv2.IMREAD_COLOR)
            if img is not None:
                return img
        except Exception:
            pass
    pix = page.get_pixmap(dpi=150)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)
    return cv2.cvtColor(a, cv2.COLOR_RGB2BGR) if pix.n == 3 else cv2.cvtColor(a, cv2.COLOR_GRAY2BGR)


def item_boxes(items, W, H):
    out = []
    for it in items:
        s = max(it.get("s", 0.022), 0.012) * W
        x, y = it["x"] * W, it["y"] * H
        w = max(len(it["t"]) * s * 0.46, s * 0.9)
        out.append(dict(box=[x, y - 1.25 * s, x + w, y + 0.4 * s],
                        y=y, s=s / W, t=it["t"].strip()))
    return out


def clean_desc(t):
    t = t.strip()
    t = re.sub(r"^[\s•\-\*·]+", "", t)
    m = re.match(r"^\[?\s*diagram\s*:?\s*(.+?)\s*\]?$", t, re.I)
    if m:
        t = m.group(1)
    m = re.search(r"\[\s*diagram\s*:\s*([^\]]+)", t, re.I)       # marker mid-line
    if m:
        t = m.group(1)
    if t.count("[") != t.count("]"):                             # transcription debris
        t = t.replace("[", "").replace("]", "")
    t = re.sub(r"^(fig(ure)?|diagram|graph|chart|sketch|drawing)\s*[.\-:]*\s*", "", t, flags=re.I)
    t = re.sub(r"^of\s+", "", t, flags=re.I)
    t = re.sub(r"^\d+(\.\d+)*\s*", "", t)
    t = re.split(r"\s*[;|]\s*|\s+\(a\)", t)[0]
    if len(t) > 70:
        t = t[:67].rsplit(" ", 1)[0] + "…"
    return t.strip(" .-:") or "Diagram"


def page_figures(img, items):
    """A figure is the band of page above a caption ("Fig :- ...") or around a
    "[Diagram: ...]" marker the transcriber placed on the drawing."""
    H, W = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg = cv2.GaussianBlur(gray, (0, 0), 25)
    ink = (np.clip(gray / np.maximum(bg, 1), 0, 1.5) < 0.94).astype(np.uint8)
    ink[:, :int(0.02 * W)] = 0
    ink[:, int(0.945 * W):] = 0          # spiral binding
    ink[int(0.99 * H):, :] = 0

    boxes = item_boxes(items, W, H)
    anchors = sorted([b for b in boxes if ANCHOR.match(b["t"]) and len(b["t"]) < 100], key=lambda b: b["y"])

    def line_text(a):
        # a caption is often split across several text items on one baseline
        same = [b for b in boxes if abs(b["y"] - a["y"]) < 0.012 * H]
        same.sort(key=lambda b: b["box"][0])
        return " ".join(b["t"] for b in same if b["t"]) or a["t"]

    # ink the transcriber did not write down: pencil strokes, i.e. drawing
    text_mask = np.zeros((H, W), np.uint8)
    for b in boxes:
        x0, y0, x1, y1 = b["box"]
        cv2.rectangle(text_mask, (max(0, int(x0 - 0.006 * W)), max(0, int(y0 - 0.004 * H))),
                      (min(W - 1, int(x1 + 0.006 * W)), min(H - 1, int(y1 + 0.004 * H))), 1, -1)
    drawing = ((gray < 165).astype(np.uint8)) & ~text_mask

    out = []
    for i, a in enumerate(anchors):
        ay = a["y"]
        prev_y = anchors[i - 1]["y"] if i else 0
        next_y = anchors[i + 1]["y"] if i + 1 < len(anchors) else H
        above = (int(max(prev_y + 0.012 * H, ay - 0.45 * H, 0)), int(ay + 0.02 * H))
        below = (int(max(ay - 0.01 * H, 0)), int(min(next_y - 0.006 * H, ay + 0.45 * H, H)))

        def score(b):
            return drawing[b[0]:b[1]].sum() / float(max(1, (b[1] - b[0]) * W))

        t = a["t"].lstrip().lower()
        if t.startswith("["):                       # marker sits on the drawing
            band = (int(max(prev_y + 0.012 * H, ay - 0.20 * H, 0)), int(min(H, ay + 0.12 * H)))
        elif re.match(r"^fig(ure)?\b", t):          # "Fig :- ..." is a caption under the drawing
            band = above if score(above) >= 0.0012 else below
        elif re.match(r"^(diagram|graph|chart|sketch|drawing)\b", t) or \
                re.search(r"\b(diagram|drawing|labelling|figure)\s*$", t):
            band = below if score(below) >= 0.0012 else above   # title above the drawing
        else:
            band = above if score(above) >= score(below) else below

        y0, y1 = band
        if y1 - y0 < 0.06 * H or score(band) < 0.0012:
            continue                       # caption with no drawing around it

        # keep only the rows and columns the pencil actually marks
        sub = drawing[y0:y1]
        rows = np.where(sub.sum(axis=1) >= max(4, int(0.002 * W)))[0]
        if len(rows) < 5:
            continue
        ry0, ry1 = int(np.percentile(rows, 1)), int(np.percentile(rows, 99))
        strip = sub[ry0:ry1 + 1]
        cols = np.where(strip.sum(axis=0) >= 3)[0]
        if len(cols) < 0.05 * W:
            continue
        cx0, cx1 = int(np.percentile(cols, 1)), int(np.percentile(cols, 99))
        if (ry1 - ry0) < 0.035 * H:
            continue
        box = [max(0, cx0 - 12), y0 + ry0 - 12, min(W, cx1 + 12), y0 + ry1 + 12]
        # junk: a crop that is really just written lines, or a "Page :- 63" reference
        draw_frac = drawing[box[1]:box[3], box[0]:box[2]].mean()
        text_frac = text_mask[box[1]:box[3], box[0]:box[2]].mean()
        if draw_frac < 0.02 or text_frac > 0.8:
            continue
        if re.match(r"^[\s•\-\*]*page\s*:?-?\s*\d+", a["t"], re.I):
            continue
        out.append(dict(box=box, desc=clean_desc(line_text(a)), ay=ay))

    # one crop per figure: drop a crop that is almost entirely inside another
    out.sort(key=lambda f: f["box"][1])
    kept = []
    for f in out:
        y0, y1 = f["box"][1], f["box"][3]
        covered = 0.0
        for k in kept:
            a, b = max(y0, k["box"][1]), min(y1, k["box"][3])
            if b > a:
                covered = max(covered, (b - a) / float(max(1, y1 - y0)))
        if covered < 0.6:
            kept.append(f)

    # "Diagram" tells nobody anything: use the nearest heading above it
    for f in kept:
        if f["desc"].lower() not in ("diagram", "diagram drawing", "diagram labelling",
                                     "labelling", "(labelling)", "drawing", ""):
            continue
        top = min(f["box"][1], f.get("ay", f["box"][1]))
        near = [b for b in boxes if b["y"] < top and (top - b["y"]) / H < 0.5
                and 3 < len(b["t"]) < 60]
        named = [b for b in near if re.search(r"\b(diagram|drawing|figure)\b", b["t"], re.I)
                 or b["t"].rstrip().endswith(":")]
        pool = named or near
        pool = [b for b in pool if not re.match(r"^(diagram|fig|figure|graph|chart|sketch|drawing)\s*[.\-:]?\s*$", b["t"], re.I)]
        pool.sort(key=lambda b: b["y"])
        if pool:
            f["desc"] = clean_desc(pool[-1]["t"])
    return kept


def crop(img, box, pad=0.012):
    H, W = img.shape[:2]
    x0, y0, x1, y1 = box
    px, py = int(pad * W), int(pad * H)
    x0, y0 = max(0, x0 - px), max(0, y0 - py)
    x1, y1 = min(W, x1 + px), min(H, y1 + py)
    return img[y0:y1, x0:x1]


def build(chapters_to_do=None):
    rows = []
    for num, name, path in chapters():
        if chapters_to_do and num not in chapters_to_do:
            continue
        doc = fitz.open(path)
        pages = transcript(num)
        n_before = len(rows)
        for p in range(doc.page_count):
            items = pages[p]["items"] if p < len(pages) else []
            img = native_image(doc, doc[p])
            for fig in page_figures(img, items):
                rows.append(dict(chapter=num, chapter_name=name, page=p + 1,
                                 box=fig["box"], desc=fig["desc"], file=path))
            H, W = img.shape[:2]
            for fx0, fy0, fx1, fy1, desc in EXTRA.get((num, p + 1), []):
                rows.append(dict(chapter=num, chapter_name=name, page=p + 1,
                                 box=[int(fx0 * W), int(fy0 * H), int(fx1 * W), int(fy1 * H)],
                                 desc=desc, file=path))
        print("ch%02d %-38s pages %3d figures %2d" % (num, name[:38], doc.page_count, len(rows) - n_before))
    return rows


def export(rows):
    doc = fitz.open()
    font = "helv"
    A4 = fitz.paper_rect("a4")
    margin = 34
    toc = []
    seen = None
    added = 0
    for r in rows:
        if not os.path.exists(r["file"]):
            continue
        src = fitz.open(r["file"])
        c = crop(native_image(src, src[r["page"] - 1]), r["box"])
        src.close()
        if c.size == 0:
            continue
        # the phone photos of pencil are pale: paper sits at ~p72, so map that to white
        lo, hi = np.percentile(cv2.cvtColor(c, cv2.COLOR_BGR2GRAY), (3, 72))
        c = np.clip((c.astype(np.float32) - lo) * (255.0 / max(24.0, hi - lo)), 0, 255).astype(np.uint8)
        page_out = doc.new_page(width=A4.width, height=A4.height)
        desc = r["desc"] or "Diagram"

        # caption above the figure: chapter, what the diagram is, source page
        y = margin
        page_out.insert_text((margin, y + 9), "Chapter %d · %s" % (r["chapter"], r["chapter_name"]),
                             fontsize=9, fontname=font, color=(0.35, 0.35, 0.38))
        y += 20
        size = 13
        while fitz.get_text_length(desc, fontname=font, fontsize=size) > A4.width - 2 * margin - 46 and size > 8:
            size -= 0.5
        page_out.insert_text((margin, y + size), desc, fontsize=size, fontname=font, color=(0.05, 0.05, 0.06))
        wdesc = fitz.get_text_length(desc, fontname=font, fontsize=size)
        page_out.insert_text((margin + wdesc + 8, y + size), "· p. %d" % r["page"],
                             fontsize=size, fontname=font, color=(0.45, 0.45, 0.48))
        y += size + 12
        page_out.draw_line(fitz.Point(margin, y), fitz.Point(A4.width - margin, y),
                           color=(0.75, 0.75, 0.78), width=0.7)
        y += 10

        ch, cw = c.shape[:2]
        scale = min((A4.width - 2 * margin) / cw, (A4.height - margin - y) / ch, 1.8)
        ok, buf = cv2.imencode(".jpg", c, [cv2.IMWRITE_JPEG_QUALITY, 88])
        page_out.insert_image(fitz.Rect(margin, y, margin + cw * scale, y + ch * scale), stream=buf.tobytes())

        pno = doc.page_count
        if r["chapter"] != seen:
            seen = r["chapter"]
            toc.append([1, "Chapter %d — %s" % (r["chapter"], r["chapter_name"]), pno])
        toc.append([2, "%s  (p. %d)" % (desc, r["page"]), pno])
        added += 1

    doc.set_toc(toc)
    doc.save(OUT_PDF, garbage=3, deflate=True)
    doc.close()
    return added


if __name__ == "__main__":
    rows = build()
    if "--dump" in sys.argv:
        json.dump(rows, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("figures:", len(rows), "->", MANIFEST)
    else:
        n = export(rows)
        json.dump(rows, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("pages written:", n, "->", OUT_PDF)
