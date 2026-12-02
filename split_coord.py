from pypdf import PdfReader, PdfWriter
import sys, os, re

def safe(s):
    return s.encode("ascii", errors="replace").decode("ascii")

src = "subjects/biology/notes/Chapter 06 - Coordination - Extracted Text.pdf"
r = PdfReader(src)
print("Total pages:", len(r.pages))

page_texts = []
for i, p in enumerate(r.pages):
    try:
        t = p.extract_text() or ""
    except Exception:
        t = ""
    page_texts.append(t)

for i, t in enumerate(page_texts):
    lower = t.lower()
    markers = []
    if "chemical coordination" in lower or ("coordination" in lower and any(k in lower for k in ["hormone", "insulin", "adrenaline", "pancreas"])):
        markers.append("CHEMICAL-COORDINATION")
    if any(k in lower for k in ["nerve", "neuron", "reflex", "synapse"]):
        markers.append("NERVES")
    if any(k in lower for k in ["eye", "retina", "iris", "lens"]):
        markers.append("EYES")
    first_line = t.strip().split(chr(10))[0] if t.strip() else "(empty)"
    print(f"Page {i+1}: {', '.join(markers)} | {safe(first_line[:80])}")
