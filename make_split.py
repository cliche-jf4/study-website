from pypdf import PdfReader, PdfWriter

src = "subjects/biology/notes/Chapter 06 - Coordination - Extracted Text.pdf"
r = PdfReader(src)

# Part 1: Pages 1-16 (nerves + eyes) -> Chapter 6 (Eye & Nerves)
w1 = PdfWriter()
for i in range(0, 16):
    w1.add_page(r.pages[i])
out1 = "subjects/biology/notes/Chapter 06 - Eye & Nerves - Extracted Text.pdf"
with open(out1, "wb") as f:
    w1.write(f)
print(f"Wrote {out1}: {len(w1.pages)} pages")

# Part 2: Pages 17-24 (chemical coordination) -> Chapter 7 (Chemical Coordination)
w2 = PdfWriter()
for i in range(16, 24):
    w2.add_page(r.pages[i])
out2 = "subjects/biology/notes/Chapter 07 - Chemical Coordination - Extracted Text.pdf"
with open(out2, "wb") as f:
    w2.write(f)
print(f"Wrote {out2}: {len(w2.pages)} pages")
