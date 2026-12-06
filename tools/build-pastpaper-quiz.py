#!/usr/bin/env python3
"""
Generate js/pastpaper-data.js (window.PASTPAPER_QUIZ) from all 154 Edexcel IGCSE
Question Paper + Mark Scheme PDFs listed in js/data.js.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
import pymupdf

pymupdf.TOOLS.mupdf_display_errors(False)

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "js" / "data.js"
OUT_JS = ROOT / "js" / "pastpaper-data.js"

PUA_MAP = str.maketrans({
    "\uf020": " ",
    "\uf02b": "+",
    "\uf02d": "-",
    "\uf03c": "<",
    "\uf03d": "=",
    "\uf03e": ">",
    "\uf070": "π",
    "\uf0a3": "≤",
    "\uf0b0": "°",
    "\uf0b1": "±",
    "\uf0b3": "≥",
    "\uf0b4": "×",
    "\uf0b7": "•",
    "\uf0b8": "÷",
    "\uf0d6": "√",
    "\uf0de": "⇒",
    "\u2010": "-",
    "\u2011": "-",
    "\u2012": "-",
    "\u2212": "-",
    "\u00a0": " ",
    "\ufb01": "fi",
    "\ufb02": "fl",
})
PUA_STRIP_RE = re.compile(r"[\uf000-\uf0ff]")
TOTAL_ROW_RE = re.compile(r"(?:total\s*(?:for\s+question\s+\d+\s*[=:]?\s*)?\d*\s*marks?\b|^\s*total\s*[=:]\s*\d+\s*$)", re.I)
QREF_RE = re.compile(
    r"^(?:Q\s*)?(\d{1,2})?\s*(\([a-z]{1,2}\))?\s*(\([ivxlcdm]+\))?(?:\s*(\([a-z]\)))?\s*$",
    re.I,
)
MCQ_ANS_RE = re.compile(r"^([ABCD])(?:\s*\([^\)]*\)|\s+is\s+(?:not\s+the\s+answer|incorrect|correct)|\s*$)", re.M)
ANY_N_RE = re.compile(r"\bany\s+(?:(\d+)|one|two|three|four|five|six)\s+(?:from|of)\b", re.I)
NUM_WORD = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
DRAW_CUE_RE = re.compile(r"\b(?:draw|sketch|plot|complete\s+the\s+diagram|on\s+the\s+grid|on\s+the\s+diagram)\b", re.I)
PROOF_CUE_RE = re.compile(r"\b(?:show\s+that|prove\s+that|hence\s+show)\b", re.I)


def clean_pua(s: str) -> str:
    if not s:
        return ""
    s = s.translate(PUA_MAP)
    s = PUA_STRIP_RE.sub(" ", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def load_yearwise_entries() -> list[dict]:
    txt = DATA_JS.read_text(encoding="utf-8")
    entries = []
    # Match each subject slug block and its yearwisePapers entries
    subj_blocks = re.split(r'\bslug:\s*"([^"]+)"', txt)
    for i in range(1, len(subj_blocks), 2):
        slug = subj_blocks[i]
        block = subj_blocks[i + 1]
        m = re.search(r"yearwisePapers:\s*\[(.*?)\n\s*\],", block, re.S)
        if not m:
            continue
        for line in m.group(1).splitlines():
            line = line.strip().rstrip(",")
            if not line.startswith("{"):
                continue
            # Convert JS object literal keys to JSON
            js_obj = re.sub(r'(\b(?:year|session|unit|label|qp|ms|er)\b)\s*:', r'"\1":', line)
            obj = json.loads(js_obj)
            obj["subject"] = slug
            entries.append(obj)
    return entries


def extract_qp_snippets(qp_path: Path) -> dict[int, str]:
    """Extract first-line snippet per question number from a QP PDF."""
    snippets: dict[int, str] = {}
    try:
        doc = pymupdf.open(str(qp_path))
    except Exception:
        return snippets
    for page in doc:
        txt = clean_pua(page.get_text("text"))
        for line in txt.splitlines():
            line = line.strip()
            m = re.match(r"^(\d{1,2})\s+([A-Z(].{12,180})$", line)
            if m:
                qno = int(m.group(1))
                if 1 <= qno <= 35 and qno not in snippets:
                    snippets[qno] = m.group(2).strip()
    return snippets


def detect_header_columns(spans: list[tuple[float, float, str]]) -> tuple[list[tuple[float, str]], float] | None:
    """Detect ([(x0, col_name), ...], q_right_x) from spans on a table header row."""
    found: dict[str, float] = {}
    q_x1 = 125.0
    for x0, x1, raw in spans:
        h = clean_pua(raw).lower()
        if not h:
            continue
        if ("question" in h or h == "ques") and "q" not in found:
            found["q"] = x0
            q_x1 = x1 + 11.0
        elif "working" in h and "work" not in found:
            found["work"] = x0
        elif ("answer" in h or "scheme" in h) and "ans" not in found:
            found["ans"] = x0
        elif "mark" in h and "note" in h:
            if "mark" not in found:
                found["mark"] = x0
            if "notes" not in found:
                found["notes"] = x0 + 34.0
        elif ("note" in h or "guidance" in h) and "notes" not in found:
            found["notes"] = x0
        elif "mark" in h and "mark" not in found:
            found["mark"] = x0
    if "q" in found and ("ans" in found or "work" in found) and "mark" in found:
        return sorted((x, name) for name, x in found.items()), q_x1
    return None


def assign_col(x0: float, cols: list[tuple[float, str]], q_right: float) -> str:
    """Assign a span's x0 coordinate to the matching MS column."""
    if x0 < q_right:
        return "q"
    # Pick the rightmost non-q column whose adjusted start <= x0
    non_q = [(cx, name) for cx, name in cols if name != "q"]
    chosen = non_q[0][1]
    prev_x = q_right
    for cx, name in non_q:
        # Centred headers (Answer, Notes) can sit 45pt right of their left-aligned body
        pad = 22 if name == "mark" else (48 if cx - prev_x > 130 else 14)
        if x0 >= cx - pad:
            chosen = name
        prev_x = cx
    return chosen


def parse_marks_cell(raw: str) -> int | None:
    t = clean_pua(raw)
    if not t:
        return None
    m = re.search(r"\[(\d{1,2})\]", t)
    if m:
        return int(m.group(1))
    nums = [int(x) for x in re.findall(r"(?<!\d)(\d{1,2})(?!\d)", t) if 1 <= int(x) <= 25]
    if nums:
        lines = [ln.strip() for ln in t.splitlines() if ln.strip()]
        for ln in reversed(lines):
            if re.fullmatch(r"\d{1,2}", ln):
                return int(ln)
    tokens = re.findall(r"\b[MAB](\d)\b", t)
    if tokens:
        return sum(int(x) for x in tokens)
    return nums[-1] if nums else None


def parse_qref(raw: str, cur_q: int | None) -> tuple[int | None, str] | None:
    t = re.sub(r"\s+", " ", clean_pua(raw)).strip()
    if not t or len(t) > 22:
        return None
    if re.search(r"question|number|continued", t, re.I):
        return None
    m = QREF_RE.match(t)
    if not m:
        return None
    q_str, p1, p2, p3 = m.groups()
    if not any([q_str, p1, p2, p3]):
        return None
    qno = int(q_str) if q_str else cur_q
    if qno is None:
        return None
    sub = "".join(x for x in (p1, p2, p3) if x)
    ref = f"{qno}{sub}" if sub else str(qno)
    return qno, ref


def extract_ms_rows(ms_path: Path) -> list[dict]:
    """Extract ordered raw marking rows [{qno, ref, work, ans, notes, marks}] via span x-coords."""
    doc = pymupdf.open(str(ms_path))
    rows_out: list[dict] = []
    cur_q: int | None = None
    last_cols: list[tuple[float, str]] | None = None

    for page in doc:
        raw_txt = page.get_text("text")
        txt_head = clean_pua(raw_txt[:500]).lower()
        if not raw_txt.strip() or "general marking guidance" in txt_head or "general principles" in txt_head:
            continue

        # Collect spans grouped by y-line
        all_spans: list[tuple[float, float, float, str]] = []
        for b in page.get_text("dict").get("blocks", []):
            if b.get("type") != 0:
                continue
            for ln in b.get("lines", []):
                y0 = ln["bbox"][1]
                if y0 > page.rect.height - 42:
                    continue
                for sp in ln.get("spans", []):
                    t = clean_pua(sp.get("text", ""))
                    if t:
                        all_spans.append((y0, sp["bbox"][0], sp["bbox"][2], t))

        all_spans.sort(key=lambda s: (s[0], s[1]))
        lines: list[list[tuple[float, float, str]]] = []
        cur_y = None
        for y0, x0, x1, t in all_spans:
            if cur_y is None or abs(y0 - cur_y) > 5:
                lines.append([(x0, x1, t)])
                cur_y = y0
            else:
                lines[-1].append((x0, x1, t))

        cols = last_cols
        in_table = False
        skip_until = -1
        for li, line_spans in enumerate(lines):
            if li <= skip_until:
                continue
            # Check 1, 2, or 3 adjacent y-lines for multi-line table headers
            hdr = detect_header_columns(line_spans)
            used_extra = 0
            if not hdr and li + 1 < len(lines):
                hdr = detect_header_columns(line_spans + lines[li + 1])
                used_extra = 1
            if not hdr and li + 2 < len(lines):
                hdr = detect_header_columns(line_spans + lines[li + 1] + lines[li + 2])
                used_extra = 2
            if hdr:
                cols = hdr
                last_cols = hdr
                in_table = True
                skip_until = li + used_extra
                continue
            if not cols:
                continue
            if not in_table and last_cols:
                in_table = True

            line_txt = " ".join(t for _, _, t in line_spans)
            if TOTAL_ROW_RE.search(line_txt):
                continue
            if re.match(r"^(?:number|additional|guidance|marks?)$", line_txt.strip(), re.I):
                continue

            buckets = {"q": [], "work": [], "ans": [], "notes": [], "mark": []}
            col_list, q_right = cols
            for x0, _x1, t in sorted(line_spans, key=lambda s: s[0]):
                buckets[assign_col(x0, col_list, q_right)].append(t)

            q_raw = " ".join(buckets["q"]).strip()
            w_raw = " ".join(buckets["work"]).strip()
            a_raw = " ".join(buckets["ans"]).strip()
            n_raw = " ".join(buckets["notes"]).strip()
            m_raw = " ".join(buckets["mark"]).strip()

            parsed_ref = parse_qref(q_raw, cur_q)
            marks = parse_marks_cell(m_raw)
            if parsed_ref:
                cur_q, ref = parsed_ref
                rows_out.append({
                    "qno": cur_q,
                    "ref": ref,
                    "work": w_raw,
                    "ans": a_raw,
                    "notes": n_raw,
                    "marks": marks,
                })
            elif rows_out:
                prev = rows_out[-1]
                if w_raw:
                    prev["work"] = (prev["work"] + "\n" + w_raw).strip()
                if a_raw:
                    prev["ans"] = (prev["ans"] + "\n" + a_raw).strip()
                if n_raw:
                    prev["notes"] = (prev["notes"] + "\n" + n_raw).strip()
                if prev["marks"] is None and marks is not None:
                    prev["marks"] = marks

    return [r for r in rows_out if r["marks"] and r["marks"] >= 1 and (r["ans"] or r["work"])]


def try_parse_single_number(s: str) -> float | None:
    t = clean_pua(s).splitlines()[0].strip() if s else ""
    if not t or len(t) > 28:
        return None
    # Reject coordinates, equations, multiple values, or words
    if any(ch in t for ch in (",", ";", "=", "<", ">", "(", ")", "±", ":")):
        return None
    if re.search(r"[a-df-zA-DF-Z]{3,}", t):
        return None
    t_num = re.sub(r"\s*(?:cm|mm|m|km|kg|g|s|ms|min|h|hz|n|j|kj|w|kw|v|a|ma|ohm|ω|pa|kpa|°c|°|%)\b.*$", "", t, flags=re.I).strip()
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*(?:×|x)\s*10\s*\^?\s*(-?\d+)", t_num, re.I)
    if m:
        return float(f"{m.group(1)}e{m.group(2)}")
    m = re.fullmatch(r"(-?\d+)\s*/\s*(\d+)", t_num)
    if m and int(m.group(2)) != 0:
        return int(m.group(1)) / int(m.group(2))
    if re.fullmatch(r"-?\d+(?:\.\d+)?", t_num):
        return float(t_num)
    return None


def extract_prose_points(ans: str, notes: str) -> tuple[list[dict], bool]:
    """Split mark scheme answer text into [{label, alts, reject}] and anyN flag."""
    any_n = bool(ANY_N_RE.search(ans))
    lines = []
    for raw in ans.splitlines():
        t = raw.strip()
        if not t or re.match(r"^(?:an\s+explanation|a\s+description|a\s+comparison|any\s+|accept\s+|allow\s+|ignore\s+)", t, re.I):
            if re.match(r"^allow\s+", t, re.I):
                pass
            else:
                continue
        if re.match(r"^(?:•|-|\*|M\d+|B\d+|A\d+|\d+[.)])", t):
            lines.append(t)
        elif lines and not t.endswith(":"):
            lines[-1] += " " + t
        elif len(t) > 3:
            lines.append(t)

    # Extract reject phrases from notes
    rejects = []
    for ln in (notes or "").splitlines():
        m = re.search(r"(?:do\s+not\s+accept|reject)\s+(.+)", ln, re.I)
        if m:
            rej = re.sub(r"[^a-z0-9\s]", " ", m.group(1).lower()).strip()
            if 3 <= len(rej) <= 45:
                rejects.append(rej)

    points = []
    for ln in lines:
        cleaned = re.sub(r"^(?:[•\-*]|\d+[.)]|M\d+|B\d+|A\d+)\s*", "", ln).strip()
        cleaned = re.sub(r"\(\d+\)\s*$", "", cleaned).strip()
        cleaned = re.sub(r"\b(?:eq|OWTTE|ORA|accept\s+reverse\s+argument)\b", "", cleaned, flags=re.I).strip()
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" ;,.")
        if len(cleaned) < 2:
            continue
        raw_alts = [a.strip() for a in re.split(r"\s*/\s*|\s+or\s+", cleaned, flags=re.I) if len(a.strip()) >= 2]
        alts = []
        for a in raw_alts:
            # Remove parenthetical optional words, keep concise core
            core = re.sub(r"\([^\)]*\)", "", a).strip()
            core = re.sub(r"\s+", " ", core).strip(" ;,.")
            if len(core) >= 2:
                alts.append(core)
        if not alts and cleaned:
            alts = [cleaned[:60]]
        if alts:
            points.append({"label": cleaned[:85], "alts": alts[:6]})
    all_alts_norm = " ".join(a.lower() for pt in points for a in pt["alts"])
    safe_rej = [r for r in rejects if r not in all_alts_norm and len(r) >= 12 and not r.startswith("reference to")]
    if safe_rej:
        for pt in points:
            pt["reject"] = safe_rej[:3]
    return points, any_n


def build_part(row: dict, subject: str, part_id: str, snippet: str) -> dict:
    marks = row["marks"]
    ans = row["ans"]
    work = row["work"]
    notes = row["notes"]
    scheme = "\n".join(x for x in (work and f"Working:\n{work}", ans, notes and f"Notes:\n{notes}") if x).strip()
    prompt = snippet or "Answer this question using the Question Paper PDF ('Show paper PDF' button above)."

    # 1. MCQ
    if marks == 1:
        m_mcq = MCQ_ANS_RE.match(ans.strip())
        if m_mcq:
            return {
                "id": part_id,
                "ref": row["ref"],
                "prompt": prompt,
                "marks": 1,
                "type": "mcq",
                "options": [{"key": k, "text": f"Option {k}"} for k in ("A", "B", "C", "D")],
                "answer": {"key": m_mcq.group(1)},
                "scheme": scheme,
            }

    # 2. Drawing / Proof / Symbolic FPM -> draw or selfmark
    if DRAW_CUE_RE.search(prompt) or DRAW_CUE_RE.search(ans):
        pts, _ = extract_prose_points(ans or work, notes)
        sm_pts = [{"label": p["label"], "alts": p["alts"], "marks": 1} for p in pts[:marks]]
        while len(sm_pts) < marks:
            sm_pts.append({"label": f"Marking criterion {len(sm_pts) + 1} achieved", "alts": [f"criterion {len(sm_pts) + 1}"], "marks": 1})
        return {
            "id": part_id,
            "ref": row["ref"],
            "prompt": prompt,
            "marks": marks,
            "type": "draw",
            "answer": {"points": sm_pts},
            "scheme": scheme,
        }

    if subject == "further-pure-maths" or PROOF_CUE_RE.search(prompt):
        sm_pts = [{"label": f"Step / Mark {i + 1} achieved", "alts": [f"step {i + 1}"], "marks": 1} for i in range(marks)]
        return {
            "id": part_id,
            "ref": row["ref"],
            "prompt": prompt,
            "marks": marks,
            "type": "selfmark",
            "answer": {"points": sm_pts},
            "scheme": scheme,
        }

    # 3. Numeric
    num_val = try_parse_single_number(ans)
    if num_val is not None and marks <= 4:
        ans_obj: dict = {"value": num_val, "rtol": 0.015}
        if work:
            w_pts, _ = extract_prose_points(work, "")
            if w_pts:
                ans_obj["working"] = w_pts[:max(1, marks - 1)]
        return {
            "id": part_id,
            "ref": row["ref"],
            "prompt": prompt,
            "marks": marks,
            "type": "numeric",
            "answer": ans_obj,
            "scheme": scheme,
        }

    # 4. Short written (Science / text)
    pts, any_n = extract_prose_points(ans, notes)
    if subject != "mathematics-b" and len(pts) >= marks and not re.search(r"[=∫∑]|\\[a-z]+", ans):
        if len(pts) == marks and not any_n:
            return {
                "id": part_id,
                "ref": row["ref"],
                "prompt": prompt,
                "marks": marks,
                "type": "short",
                "answer": {"mode": "all", "points": pts},
                "scheme": scheme,
            }
        return {
            "id": part_id,
            "ref": row["ref"],
            "prompt": prompt,
            "marks": marks,
            "type": "short",
            "answer": {"mode": "anyN", "n": marks, "points": pts},
            "scheme": scheme,
        }

    # 5. Fallback: selfmark with marking points summing to marks
    sm_pts = [{"label": p["label"], "alts": p["alts"], "marks": 1} for p in pts[:marks]]
    while len(sm_pts) < marks:
        sm_pts.append({"label": f"Mark {len(sm_pts) + 1} (compare with mark scheme)", "alts": [f"mark {len(sm_pts) + 1}"], "marks": 1})
    return {
        "id": part_id,
        "ref": row["ref"],
        "prompt": prompt,
        "marks": marks,
        "type": "selfmark",
        "answer": {"points": sm_pts},
        "scheme": scheme,
    }


def process_entry(e: dict) -> tuple[str, dict | None]:
    qp_rel = e["qp"]
    ms_rel = e["ms"]
    rows = extract_ms_rows(ROOT / ms_rel)
    if not rows:
        return ms_rel, None
    snippets = extract_qp_snippets(ROOT / qp_rel)
    groups_map: dict[int, list[dict]] = {}
    seen_ids: set[str] = set()
    for r in rows:
        qno = r["qno"]
        base_id = re.sub(r"[^a-z0-9]+", "-", r["ref"].lower()).strip("-")
        pid = base_id
        k = 2
        while pid in seen_ids:
            pid = f"{base_id}-{k}"
            k += 1
        seen_ids.add(pid)
        part = build_part(r, e["subject"], pid, snippets.get(qno, ""))
        groups_map.setdefault(qno, []).append(part)

    groups = []
    for qno in sorted(groups_map):
        parts = groups_map[qno]
        groups.append({
            "id": f"q{qno}",
            "title": f"Question {qno}",
            "context": snippets.get(qno, ""),
            "declaredMarks": sum(p["marks"] for p in parts),
            "parts": parts,
        })

    qid = f"pp-{e['subject']}-{e['year']}-{re.sub(r'[^a-z0-9]+', '-', e['session'].lower())}-{e['unit'].lower()}"
    return qp_rel, {
        "id": qid,
        "subject": e["subject"],
        "title": e["label"],
        "files": [qp_rel],
        "qpPdf": qp_rel,
        "msPdf": ms_rel,
        "source": ms_rel,
        "groups": groups,
    }


def main():
    entries = load_yearwise_entries()
    quizzes = {}
    empty_papers = []
    for e in entries:
        key, quiz = process_entry(e)
        if quiz is None:
            empty_papers.append(key)
        else:
            quizzes[key] = quiz

    js = "// GENERATED by tools/build-pastpaper-quiz.py (do not hand-edit)\nwindow.PASTPAPER_QUIZ = " + json.dumps(quizzes, ensure_ascii=False) + ";\n"
    OUT_JS.write_text(js, encoding="utf-8")
    print(f"pastpaper-data.js written: {len(quizzes)}/{len(entries)} papers ({len(js)/1024:.0f} KB), empty={len(empty_papers)}")
    for ep in empty_papers[:15]:
        print("  EMPTY:", ep)


if __name__ == "__main__":
    main()
