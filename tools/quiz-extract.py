#!/usr/bin/env python3
"""
Dump a worksheet PDF into a text file an author (human or agent) can turn into quiz JSON.

  python tools/quiz-extract.py <pdf> <id> [--no-images]

Writes:
  quiz-src/_work/<id>.txt          page-by-page text in reading order with style hints
  assets/quiz-img/<id>-p<N>-i<K>.<ext>   RAW embedded images (no text overlays => no answer leakage)

Style hints on each line: [size|B=bold|#colour]. Answer text in solved keys is usually a distinct colour.
Image lines look like:  [IMG assets/quiz-img/<id>-p2-i0.png 480x320 @y=312]
"""
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "assets" / "quiz-img"
WORK = ROOT / "quiz-src" / "_work"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__)
        sys.exit(1)
    pdf, qid = Path(args[0]), args[1]
    save_imgs = "--no-images" not in sys.argv
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(str(pdf))
    out = [f"# {pdf.name}  ({len(doc)} pages)"]
    n_imgs = 0
    for pno, page in enumerate(doc, 1):
        out.append(f"\n===== PAGE {pno} =====")
        items = []
        for b in page.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for ln in b["lines"]:
                t = "".join(s["text"] for s in ln["spans"]).strip()
                if not t:
                    continue
                s = ln["spans"][0]
                bold = "B" if (s["flags"] & 16 or "bold" in s["font"].lower()) else "-"
                items.append((ln["bbox"][1], "T", f"[{s['size']:.0f}|{bold}|#{s['color']:06x}] {t}"))
        seen = set()
        k = 0
        for info in page.get_image_info(xrefs=True):
            x = info.get("xref")
            r = pymupdf.Rect(info["bbox"])
            if r.width < 24 or r.height < 12 or not x or (x, round(r.x0), round(r.y0)) in seen:
                continue
            seen.add((x, round(r.x0), round(r.y0)))
            fname = None
            if save_imgs:
                try:
                    im = doc.extract_image(x)
                    ext = im.get("ext", "png")
                    # normalise exotic formats to PNG so every browser can show them
                    if ext not in ("png", "jpg", "jpeg"):
                        pix = pymupdf.Pixmap(doc, x)
                        if pix.n - pix.alpha >= 4:
                            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
                        fname = f"{qid}-p{pno}-i{k}.png"
                        pix.save(str(IMG_DIR / fname))
                    else:
                        fname = f"{qid}-p{pno}-i{k}.{ext}"
                        (IMG_DIR / fname).write_bytes(im["image"])
                except Exception as e:  # keep going; note it
                    fname = f"(failed: {e})"
            items.append((r.y0, "I", f"[IMG assets/quiz-img/{fname} {round(r.width)}x{round(r.height)} @y={round(r.y0)}]"))
            k += 1
            n_imgs += 1
        items.sort(key=lambda i: (round(i[0]), i[1]))
        for _, _, line in items:
            out.append(line)
    (WORK / f"{qid}.txt").write_text("\n".join(out), encoding="utf-8")
    print(f"{qid}: {len(doc)} pages, {n_imgs} images -> quiz-src/_work/{qid}.txt")


if __name__ == "__main__":
    main()
