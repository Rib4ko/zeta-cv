"""
Makes a PDF in every design and reads the skills back with three PDF readers.
    python scripts/pdf-skills.py [http://127.0.0.1:3000]
Every skill has to come out as a separate item: followed by a comma or on a line of its own.
"""
import concurrent.futures as cf
import json, pathlib, re, subprocess, sys, urllib.request
import pdfplumber
import pypdfium2 as pdfium

sys.stdout.reconfigure(encoding="utf8")
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
OUT = pathlib.Path(__file__).parent / "out" / "weak" / "pdf"
OUT.mkdir(parents=True, exist_ok=True)
SKILLS = {
    "en": ["React", "Node.js", "SQL", "AWS", "Project management", "Customer service", "Git", "HTML/CSS"],
    "ar": ["خدمة الزبائن", "Excel", "البيع", "Word", "تدبير المخزون"],
}
DESIGNS = ["classic", "modern", "compact", "rabat", "settat", "casablanca", "agadir"]

def doc(lang):
    return {
        "language": lang, "direction": "rtl" if lang == "ar" else "ltr",
        "basics": {"name": "Kevin Sample", "headline": "Engineer", "location": "Rabat", "phone": "0600000000", "email": "a@example.com", "links": []},
        "summary": "", "experience": [], "projects": [], "education": [],
        "skills": [{"group": "Technical" if lang == "en" else "تقنية", "items": SKILLS[lang]}],
        "languages": ["English (fluent)", "French (good)"], "certifications": ["Driving licence", "First aid"],
        "targetKeywordsMatched": [], "aiChanges": [],
    }

def make(design, lang):
    body = json.dumps({"doc": doc(lang), "template": design, "vars": {"fs": 9.2, "lh": 1.42, "eg": 7, "sg": 10, "mv": 12, "mh": 14, "lg": 2}}).encode()
    req = urllib.request.Request(f"{BASE}/api/export-pdf", data=body, headers={"Content-Type": "application/json"})
    path = OUT / f"{design}-{lang}.pdf"
    path.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return design, lang, path

def texts(path):
    raw = subprocess.run(["pdftotext", "-enc", "UTF-8", str(path), "-"], capture_output=True).stdout.decode("utf8")
    with pdfplumber.open(path) as p:
        plumber = "\n".join(pg.extract_text() or "" for pg in p.pages)
    d = pdfium.PdfDocument(str(path))
    fium = "\n".join(d[i].get_textpage().get_text_range() for i in range(len(d)))
    return {"pdftotext": raw, "pdfplumber": plumber, "pdfium": fium}

def apart(text, skills):
    """The skills that come out glued to the next one."""
    flat = re.sub(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069]", "", text)
    return [a for a, b in zip(skills, skills[1:]) if re.search(re.escape(a) + r"[ \t]*" + re.escape(b), flat)]

if __name__ == "__main__":
    with cf.ThreadPoolExecutor(4) as pool:
        made = list(pool.map(lambda x: make(*x), [(d, l) for l in ("en", "ar") for d in DESIGNS]))
    bad = 0
    for design, lang, path in made:
        for reader, text in texts(path).items():
            glued = apart(text, SKILLS[lang])
            bad += bool(glued)
            print(f"{'FAIL' if glued else 'ok  '} {design:10s} {lang} {reader:10s} {'glued after: ' + ', '.join(glued) if glued else ''}")
    raise SystemExit(1 if bad else 0)
