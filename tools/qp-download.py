#!/usr/bin/env python3
"""Download missing Edexcel IGCSE Biology question papers and mark schemes.

  python tools/qp-download.py

Reads the public paperlords archive index and saves any listed paper that is not
already on disk, named like the existing files: <year>_<series>_<unit>_<TYPE>.pdf
"""
import json
import urllib.request
from pathlib import Path

ROOT = Path("subjects/biology")
FOLDERS = {"QP": ROOT / "past-papers", "MS": ROOT / "mark-schemes"}
INDEX = "https://lldrclumayqoegzfxdcb.supabase.co/rest/v1/papers"
KEY = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6"
       "ImxsZHJjbHVtYXlxb2VnemZ4ZGNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxNDEw"
       "NjEsImV4cCI6MjA4MzcxNzA2MX0.lb7hAjOku_mcU_-o9EJlhA-74eSpMm3U27ssoQW5c5o")

# paperlords session label -> the series word used by the existing file names
SERIES = {"Jan": "Jan", "MayJune": "May-June", "Nov": "Nov", "MAY": "May",
          "June": "June"}

UA = {"User-Agent": "Mozilla/5.0"}

# sessions the extraction list needs that are not on disk yet
NEEDED = {"Jan 2021", "MayJune 2021", "Nov 2021"}

# paperlords has no Jan 2023 in its archive, so take those from Pearson directly
PEARSON = "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Biology/2017/exam-materials/"
EXTRA = {
    "past-papers/2023_Jan_P1_QP.pdf": PEARSON + "4bi1-1b-que-20230110.pdf",
    "past-papers/2023_Jan_P1R_QP.pdf": PEARSON + "4bi1-1br-que-20230110.pdf",
    "past-papers/2023_Jan_P2_QP.pdf": PEARSON + "4bi1-2b-que-20230117.pdf",
    "past-papers/2023_Jan_P2R_QP.pdf": PEARSON + "4bi1-2br-que-20230117.pdf",
    "mark-schemes/2023_Jan_P1_MS.pdf": PEARSON + "4bi1-1b-rms-20230302.pdf",
    "mark-schemes/2023_Jan_P1R_MS.pdf": PEARSON + "4bi1-1br-rms-20230302.pdf",
    "mark-schemes/2023_Jan_P2_MS.pdf": PEARSON + "4bi1-2b-rms-20230302.pdf",
    "mark-schemes/2023_Jan_P2R_MS.pdf": PEARSON + "4bi1-2br-rms-20230302.pdf",
}


def name(session, unit, kind):
    parts = session.split()
    year, series = parts[-1], " ".join(parts[:-1])
    return f"{year}_{SERIES.get(series, series)}_{unit}_{kind}.pdf"


def main():
    jobs = []
    for kind, folder in FOLDERS.items():
        req = urllib.request.Request(
            INDEX + f"?select=session,unit,link&category=eq.IGCSE&subject=eq.Biology"
                    f"&type=eq.{kind}&deleted_at=is.null&limit=500",
            headers={"apikey": KEY, "Authorization": "Bearer " + KEY, **UA})
        rows = json.load(urllib.request.urlopen(req, timeout=60))
        jobs += [(folder / name(r["session"], r["unit"], kind), r["link"])
                 for r in rows if r["session"] in NEEDED]
    jobs += [(ROOT / f, u) for f, u in EXTRA.items()]

    got = 0
    for dest, link in jobs:
        if dest.exists():
            continue
        print(f"downloading {dest.name}")
        for attempt in (1, 2, 3):
            part = dest.with_suffix(".part")
            try:
                with urllib.request.urlopen(urllib.request.Request(link, headers=UA), timeout=180) as f:
                    part.write_bytes(f.read())
                part.replace(dest)  # never leave a half-written pdf behind
                break
            except OSError as e:
                print(f"  {e}, retry {attempt}")
                part.unlink(missing_ok=True)
        got += 1
    print(f"{got} downloaded, {len(jobs)} wanted")


if __name__ == "__main__":
    main()
