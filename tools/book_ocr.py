"""OCR the scanned student book once, cache every page's text lines with boxes.

Usage: python book_ocr.py [first] [last]      # 1-based scanned page numbers

The cache is D:\\biology\\notes\\work\\book_ocr.json; pages already cached are
skipped, so an interrupted run just resumes.
"""
import json
import os
import sys

import numpy as np
import pymupdf as fitz
from rapidocr_onnxruntime import RapidOCR

BOOK = (r"C:\Users\farza\Documents\ilide.info-edexcel-igcse-9-1-biology-"
        r"student-book-pr_d6e1940b52d70244f9548f81aa9cf531.pdf")
OUT = r"D:\biology\notes\work\book_ocr.json"
DPI = 150


def load():
    if os.path.exists(OUT):
        return json.load(open(OUT, encoding="utf-8"))
    return {}


def run(first, last):
    data = load()
    doc = fitz.open(BOOK)
    engine = RapidOCR()
    for pno in range(first, last + 1):
        key = str(pno)
        if key in data:
            continue
        pix = doc[pno - 1].get_pixmap(dpi=DPI)
        img = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)
        res, _ = engine(img)
        lines = [{"t": text,
                  "box": [[round(float(p[0])), round(float(p[1]))] for p in box],
                  "s": round(float(score), 2)}
                 for box, text, score in (res or [])]
        data[key] = {"w": pix.width, "h": pix.height, "lines": lines}
        json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
        print("page %d: %d lines" % (pno, len(lines)), flush=True)


if __name__ == "__main__":
    a = int(sys.argv[1]) if len(sys.argv) > 1 else 9
    b = int(sys.argv[2]) if len(sys.argv) > 2 else 150
    run(a, b)
