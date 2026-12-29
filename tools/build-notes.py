#!/usr/bin/env python3
"""
Extracts structured Revision Cards, tables, callouts, and diagram images from all PDFs
under subjects/ and generates:
  - assets/pdf-img/*.png  (diagrams, figures, and vector/scanned snapshots)
  - js/pdf-notes.js       (window.PDF_NOTES mapping href -> { pages, cards })
"""

import hashlib
import json
import re
import statistics
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS_DIR = ROOT / "subjects"
IMG_DIR = ROOT / "assets" / "pdf-img"
OUT_JS = ROOT / "js" / "pdf-notes.js"

UNICODE_MAP = str.maketrans({
    "\u2010": "-",
    "\u2011": "-",
    "\u2012": "-",
    "\ufd3e": "(",
    "\ufd3f": ")",
    "\u00a0": " ",
    "\ufb01": "fi",
    "\ufb02": "fl",
})

DOT_LINE_RE = re.compile(r"^[\s.\-_•·…]{5,}$")
PAGE_NUM_RE = re.compile(r"^(?:page\s*\d+(?:\s*of\s*\d+)?|\d+\s*/\s*\d+)$", re.I)
BULLET_PREFIX_RE = re.compile(r"^(?:[-•●▪◦*]|(?:\(?[ivxlcdm]+\)|[ivxlcdm]+\))|\([a-z0-9]{1,3}\)|[a-z0-9]{1,2}[.)])\s+", re.I)
PLAIN_BULLET_RE = re.compile(r"^[-•●▪◦*]\s+")
QUESTION_HEAD_RE = re.compile(r"^(?:question\s+\d+|q\s*\d+\b|\d+\.\s+[A-Z(])", re.I)
EXPLICIT_QUESTION_RE = re.compile(r"^(?:question\s+\d+|q\s*\d+\b)", re.I)
SUB_Q_RE = re.compile(r"^\([a-z0-9]{1,3}\)", re.I)
TIP_RE = re.compile(r"^(?:n\.?b\.?\b|always remember|remember:|note:|exam(?:iner)?\s*tip|hint:|important:|warning:|only if the question)", re.I)
TIP_INLINE_RE = re.compile(r"\b(?:N\.?B\.?\b|Always remember\b|Remember:|Examiner\s+Tips?\b)", re.I)
SOLUTION_RE = re.compile(
    r"^(?:solved\s+answer(?:\s*&\s*mark\s*scheme)?|answer\s*&\s*mark\s*scheme|mark\s*scheme(?:\s+solution)?|answer\s*[:\-]|ans\s*[:\-]|\d+\s*\([a-z]+\))",
    re.I,
)
FORMULA_RE = re.compile(r"(?:^[A-Za-z0-9\s/()]{1,26}\s*=\s*[A-Za-z0-9\s/*+−\-().]{2,}$)")
STUDY_SUBDIRS = ("notes", "blank-worksheets", "solved-worksheets", "custom notes")


def clean_text(s: str) -> str:
    s = s.translate(UNICODE_MAP)
    s = re.sub(r"(?:\s*\.\s*){6,}", " ", s)
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def is_noise_line(line: str, repeated_headers: set[str]) -> bool:
    t = line.strip()
    if not t:
        return True
    if DOT_LINE_RE.match(t):
        return True
    if PAGE_NUM_RE.match(t):
        return True
    if t.lower() in repeated_headers:
        return True
    return False


def find_repeated_headers(doc: pymupdf.Document) -> set[str]:
    """Detect running header/footer strings repeated across multiple pages."""
    if len(doc) < 3:
        return set()
    counts: dict[str, int] = {}
    for page in doc:
        h = page.rect.height
        seen_on_page = set()
        for b in page.get_text("dict").get("blocks", []):
            if b.get("type") != 0:
                continue
            y0, y1 = b["bbox"][1], b["bbox"][3]
            if y0 < h * 0.08 or y1 > h * 0.92:
                for ln in b.get("lines", []):
                    raw_cln = clean_text("".join(sp.get("text", "") for sp in ln.get("spans", []))).strip()
                    if SOLUTION_RE.match(raw_cln) or TIP_RE.match(raw_cln) or QUESTION_HEAD_RE.match(raw_cln):
                        continue
                    txt = raw_cln.lower()
                    if 4 <= len(txt) <= 120:
                        seen_on_page.add(txt)
        for t in seen_on_page:
            counts[t] = counts.get(t, 0) + 1
    threshold = max(3, len(doc) // 2)
    return {t for t, c in counts.items() if c >= threshold}


def median_font_size(doc: pymupdf.Document) -> float:
    sizes = []
    for page in doc[:6]:
        for b in page.get_text("dict").get("blocks", []):
            if b.get("type") != 0:
                continue
            for ln in b.get("lines", []):
                for sp in ln.get("spans", []):
                    t = sp.get("text", "").strip()
                    if t and not DOT_LINE_RE.match(t):
                        sizes.append(sp.get("size", 11.0))
    return statistics.median(sizes) if sizes else 11.0


def extract_table_rows(page: pymupdf.Page, tab) -> list[list[str]]:
    raw_rows: list[list[str]] = []
    for r in tab.rows:
        row_cells = []
        for box in r.cells:
            if box is None:
                row_cells.append("")
            else:
                txt = page.get_text("text", clip=pymupdf.Rect(box))
                txt = clean_text(" ".join(txt.split()))
                row_cells.append(txt)
        if any(c for c in row_cells):
            raw_rows.append(row_cells)
    if not raw_rows:
        return []
    ncols = max(len(r) for r in raw_rows)
    keep_cols = [
        ci for ci in range(ncols)
        if any(ci < len(r) and r[ci] for r in raw_rows)
    ]
    if not keep_cols:
        return []
    return [[r[ci] if ci < len(r) else "" for ci in keep_cols] for r in raw_rows]


def save_region_png(page: pymupdf.Page, rect: pymupdf.Rect, doc_hash: str, pno: int, idx: int) -> dict | None:
    clipped = rect & page.rect
    if clipped.width < 24 or clipped.height < 12:
        return None
    padded = pymupdf.Rect(
        max(page.rect.x0, clipped.x0 - 4),
        max(page.rect.y0, clipped.y0 - 4),
        min(page.rect.x1, clipped.x1 + 4),
        min(page.rect.y1, clipped.y1 + 4),
    )
    pix = page.get_pixmap(clip=padded, dpi=144, alpha=False)
    if pix.width < 24 or pix.height < 16:
        return None
    fname = f"{doc_hash}-p{pno + 1}-i{idx}.png"
    out_path = IMG_DIR / fname
    pix.save(str(out_path))
    return {
        "type": "img",
        "src": f"assets/pdf-img/{fname}",
        "width": pix.width,
        "height": pix.height,
        "y0": clipped.y0,
    }


def extract_page_items(page: pymupdf.Page, doc_hash: str, pno: int, base_size: float, repeated_headers: set[str]):
    items = []

    # 1. Tables
    tab_rects: list[pymupdf.Rect] = []
    try:
        found = page.find_tables()
        for tab in found.tables:
            rect = pymupdf.Rect(tab.bbox)
            rows = extract_table_rows(page, tab)
            if len(rows) >= 2 and any(len(r) >= 2 for r in rows):
                tab_rects.append(rect)
                items.append({"y0": rect.y0, "type": "table", "rows": rows})
    except Exception:
        pass

    # 2. Images (avoid overlapping duplicates on same page)
    img_rects: list[pymupdf.Rect] = []
    img_idx = 0
    for info in page.get_image_info(xrefs=True):
        bbox = pymupdf.Rect(info["bbox"])
        if bbox.width < 24 or bbox.height < 12:
            continue
        if bbox.width < 30 and bbox.height > 250:
            continue
        if any((ir & bbox).get_area() > 0.7 * min(ir.get_area(), bbox.get_area()) for ir in img_rects):
            continue
        saved = save_region_png(page, bbox, doc_hash, pno, img_idx)
        if saved:
            img_idx += 1
            img_rects.append(bbox)
            items.append(saved)

    # 3. Vector diagrams (> 40 non-table drawings, no raster images)
    if not img_rects:
        non_tab_draws = [
            d["rect"] for d in page.get_drawings()
            if d.get("rect") and not any(tb.contains(d["rect"]) for tb in tab_rects)
        ]
        sig_draws = [r for r in non_tab_draws if r.width > 3 or r.height > 3]
        if len(sig_draws) > 40:
            union = pymupdf.Rect(sig_draws[0])
            for r in sig_draws[1:]:
                union |= r
            saved = save_region_png(page, union, doc_hash, pno, img_idx)
            if saved:
                img_rects.append(union)
                items.append(saved)

    # 4. Text blocks outside tables & image fragments
    tdict = page.get_text("dict")
    for b in tdict.get("blocks", []):
        if b.get("type") != 0:
            continue
        brect = pymupdf.Rect(b["bbox"])
        if any(tb.contains(brect) or (tb & brect).get_area() > 0.65 * brect.get_area() for tb in tab_rects):
            continue

        lines_out = []
        max_sz = 0.0
        bold_chars = 0
        total_chars = 0
        for ln in b.get("lines", []):
            raw_ln = "".join(sp.get("text", "") for sp in ln.get("spans", []))
            cln = clean_text(raw_ln)
            if is_noise_line(cln, repeated_headers):
                continue
            lines_out.append(cln)
            for sp in ln.get("spans", []):
                st = sp.get("text", "").strip()
                if not st:
                    continue
                sz = sp.get("size", base_size)
                if sz > max_sz:
                    max_sz = sz
                n = len(st)
                total_chars += n
                if (sp.get("flags", 0) & 16) or "bold" in sp.get("font", "").lower():
                    bold_chars += n

        if not lines_out:
            continue

        is_bold = total_chars > 0 and (bold_chars / total_chars) >= 0.75
        is_large = max_sz >= base_size * 1.15
        items.append({
            "y0": brect.y0,
            "type": "text",
            "lines": lines_out,
            "is_bold": is_bold,
            "is_large": is_large,
        })

    items.sort(key=lambda x: x["y0"])
    return items


def classify_text_block(lines: list[str], is_bold: bool, is_large: bool) -> dict:
    full = " ".join(lines).strip()
    first = lines[0].strip()

    # Solution markers first (e.g. "SOLVED ANSWER & MARK SCHEME:" or "1(a)(i) ...")
    if SOLUTION_RE.match(first):
        return {"kind": "callout", "variant": "solution", "title": "Solved Answer & Mark Scheme", "text": "\n".join(lines)}

    # Tip / Examiner Note markers
    if TIP_RE.match(full) or first.startswith("***") or (len(lines) == 1 and "Only if the question asks" in full):
        cleaned = re.sub(r"^\*{2,}\s*", "", full).strip()
        return {"kind": "callout", "variant": "tip", "title": "Examiner Tip & Key Note", "text": cleaned}

    # Formula blocks (must contain '=', not start lowercase, not look like a heading)
    if len(lines) <= 3 and len(full) <= 95 and FORMULA_RE.search(full) and not first[0].islower():
        return {"kind": "callout", "variant": "formula", "title": "Formula / Key Relation", "text": "\n".join(lines)}

    # Check if heading (never treat lowercase continuations, equations, or sub-questions/mark allocations as card titles)
    is_heading = False
    is_mark_alloc = first.lower().startswith("mark allocation")
    if (
        len(full) <= 105
        and not first[0].islower()
        and "=" not in full
        and not SUB_Q_RE.match(first)
        and not is_mark_alloc
        and not BULLET_PREFIX_RE.match(first)
    ):
        if is_large or (is_bold and len(full) <= 85):
            is_heading = True
    if not is_heading and len(first) <= 95 and (
        QUESTION_HEAD_RE.match(first)
        or re.match(r"^(?:chapter|unit|topic)\s*[:\-0-9]", first, re.I)
    ):
        is_heading = True

    if is_heading:
        if len(lines) > 1 and not (is_large and len(lines) <= 2):
            return {"kind": "heading_and_body", "title": first, "rest": lines[1:]}
        return {"kind": "heading", "title": full}

    # Lists (keep (a), i), etc. visible; only strip plain bullets like '-' or '•')
    list_matches = sum(1 for ln in lines if BULLET_PREFIX_RE.match(ln))
    if list_matches >= 2 or (len(lines) == 1 and BULLET_PREFIX_RE.match(first)):
        items = []
        for ln in lines:
            if BULLET_PREFIX_RE.match(ln):
                item_txt = PLAIN_BULLET_RE.sub("", ln).strip()
                items.append(item_txt)
            elif items:
                items[-1] = items[-1] + " " + ln
            else:
                items.append(ln)
        return {"kind": "list", "items": items}

    # Inline tip split inside prose
    m_tip = TIP_INLINE_RE.search(full)
    if m_tip and m_tip.start() > 25:
        before = full[:m_tip.start()].strip()
        after = full[m_tip.start():].strip()
        return {"kind": "para_and_tip", "text": before, "tip": after}

    return {"kind": "p", "text": full}


def build_cards_for_pdf(pdf_path: Path, doc_hash: str) -> dict:
    doc = pymupdf.open(str(pdf_path))
    pages_count = len(doc)
    base_size = median_font_size(doc)
    repeated_headers = find_repeated_headers(doc)

    cards: list[dict] = []
    default_title = pdf_path.stem.replace("PDF ", "").replace(" - Extracted Text", "").strip()
    current_card: dict | None = None
    in_solution_block = False

    def ensure_card(title: str = default_title, page_no: int = 1, kind: str = "topic"):
        nonlocal current_card
        if current_card is None:
            current_card = {"title": title, "page": page_no, "kind": kind, "blocks": []}
        return current_card

    def is_generic_title(title: str) -> bool:
        return not title or title == default_title or bool(
            re.match(rf"^{re.escape(default_title)}\s*\(Page\s+\d+\)$", title)
        )

    def flush_card():
        nonlocal current_card, in_solution_block
        if current_card:
            if not current_card["blocks"] and not is_generic_title(current_card["title"]):
                if cards:
                    cards[-1]["blocks"].append({"type": "p", "text": current_card["title"]})
                else:
                    current_card["blocks"].append({"type": "p", "text": current_card["title"]})
            if current_card["blocks"]:
                if current_card["kind"] == "topic":
                    variants = [b.get("variant") for b in current_card["blocks"] if b["type"] == "callout"]
                    if variants and len(current_card["blocks"]) == 1:
                        current_card["kind"] = variants[0]
                cards.append(current_card)
        current_card = None
        in_solution_block = False

    def start_new_card(title: str, page_no: int):
        nonlocal current_card, in_solution_block
        in_solution_block = False
        if current_card and not current_card["blocks"] and not is_generic_title(current_card["title"]):
            current_card["blocks"].append({"type": "p", "text": current_card["title"]})
        if current_card and current_card["blocks"]:
            flush_card()
        current_card = {"title": title, "page": page_no, "kind": "topic", "blocks": []}

    def add_lines_to_card(lines: list[str], is_bold: bool, is_large: bool, page_no: int):
        nonlocal current_card, in_solution_block
        info = classify_text_block(lines, is_bold, is_large)
        k = info["kind"]

        # Exit active solution capture only on explicit questions, sub-questions, or major section headings
        first = lines[0].strip()
        if (
            EXPLICIT_QUESTION_RE.match(first)
            or SUB_Q_RE.match(first)
            or is_large
            or re.match(r"^(?:chapter|unit|topic|section)\b", first, re.I)
        ):
            in_solution_block = False

        if k == "callout":
            c = ensure_card(f"{default_title} (Page {page_no})", page_no)
            if info["variant"] == "solution":
                in_solution_block = True
                # If last block is already a solution callout, append cleanly
                if c["blocks"] and c["blocks"][-1]["type"] == "callout" and c["blocks"][-1]["variant"] == "solution":
                    prev = c["blocks"][-1]["text"]
                    c["blocks"][-1]["text"] = (prev + "\n" + info["text"]).strip()
                    return
            elif info["variant"] == "formula":
                in_solution_block = False
                if c["blocks"] and c["blocks"][-1]["type"] == "callout" and c["blocks"][-1]["variant"] == "formula":
                    c["blocks"][-1]["text"] += "\n" + info["text"]
                    return
            c["blocks"].append({
                "type": "callout",
                "variant": info["variant"],
                "title": info["title"],
                "text": info["text"],
            })
            return

        # Fold answer bullets/numbered steps into an active solution block before heading checks
        if in_solution_block and current_card and current_card["blocks"] and current_card["blocks"][-1].get("variant") == "solution":
            joined_txt = "\n".join(lines)
            if joined_txt.lower().startswith("mark allocation"):
                in_solution_block = False
            else:
                current_card["blocks"][-1]["text"] += "\n" + joined_txt
                return

        if k == "heading":
            start_new_card(info["title"], page_no)
            return

        if k == "heading_and_body":
            start_new_card(info["title"], page_no)
            add_lines_to_card(info["rest"], False, False, page_no)
            return

        if k == "para_and_tip":
            c = ensure_card(f"{default_title} (Page {page_no})", page_no)
            c["blocks"].append({"type": "p", "text": info["text"]})
            c["blocks"].append({"type": "callout", "variant": "tip", "title": "Examiner Tip & Key Note", "text": info["tip"]})
        elif k == "list":
            c = ensure_card(f"{default_title} (Page {page_no})", page_no)
            if c["blocks"] and c["blocks"][-1]["type"] == "list":
                c["blocks"][-1]["items"].extend(info["items"])
            else:
                c["blocks"].append({"type": "list", "items": info["items"]})
        else:
            c = ensure_card(f"{default_title} (Page {page_no})", page_no)
            # Merge wrapped lowercase continuation into preceding paragraph
            if c["blocks"] and c["blocks"][-1]["type"] == "p" and info["text"][0].islower():
                c["blocks"][-1]["text"] += " " + info["text"]
            else:
                c["blocks"].append({"type": "p", "text": info["text"]})

    for pno, page in enumerate(doc):
        page_items = extract_page_items(page, doc_hash, pno, base_size, repeated_headers)
        if not page_items:
            continue

        has_top_table = any(it["type"] == "table" for it in page_items[:2])
        if current_card and (len(current_card["blocks"]) >= 6 or (has_top_table and len(current_card["blocks"]) >= 2)):
            flush_card()

        for item in page_items:
            if item["type"] == "table":
                in_solution_block = False
                c = ensure_card(f"{default_title} (Page {pno + 1})", pno + 1)
                c["blocks"].append({"type": "table", "rows": item["rows"]})
            elif item["type"] == "img":
                c = ensure_card(f"{default_title} (Page {pno + 1})", pno + 1)
                c["blocks"].append({
                    "type": "img",
                    "src": item["src"],
                    "width": item["width"],
                    "height": item["height"],
                })
            elif item["type"] == "text":
                add_lines_to_card(item["lines"], item["is_bold"], item["is_large"], pno + 1)

    flush_card()
    return {"pages": pages_count, "cards": cards}


def main():
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    for old in IMG_DIR.glob("*.png"):
        old.unlink()

    pdf_paths = sorted(
        p
        for subj_dir in SUBJECTS_DIR.iterdir()
        if subj_dir.is_dir()
        for sub in STUDY_SUBDIRS
        if (subj_dir / sub).is_dir()
        for p in (subj_dir / sub).rglob("*.pdf")
    )
    notes: dict[str, dict] = {}
    total_cards = 0
    total_imgs = 0

    for pdf_path in pdf_paths:
        rel = pdf_path.relative_to(ROOT).as_posix()
        doc_hash = hashlib.md5(rel.encode("utf-8")).hexdigest()[:8]
        entry = build_cards_for_pdf(pdf_path, doc_hash)
        notes[rel] = entry
        total_cards += len(entry["cards"])
        for c in entry["cards"]:
            total_imgs += sum(1 for b in c["blocks"] if b["type"] == "img")

    js_payload = (
        "// GENERATED by tools/build-notes.py — structured PDF revision cards (do not hand-edit)\n"
        f"window.PDF_NOTES = {json.dumps(notes, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    OUT_JS.write_text(js_payload, encoding="utf-8")
    size_kb = OUT_JS.stat().st_size / 1024
    print(f"pdf-notes.js written: {len(notes)} PDFs, {total_cards} cards, {total_imgs} diagrams ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
