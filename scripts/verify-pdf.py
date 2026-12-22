import json, pathlib, re, urllib.request
import pdfplumber
import pypdfium2 as pdfium

OUT = pathlib.Path(r"c:\Users\zdxta\Desktop\zeta cv\scripts\out")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://127.0.0.1:3099/api/export-pdf"

VARS = {"fs": 9.2, "lh": 1.42, "eg": 7.0, "sg": 10.0, "mv": 12.0, "mh": 14.0, "lg": 2.0}

DOCS = {
    "en": {
        "language": "en", "direction": "ltr",
        "basics": {
            "name": "Youssef Benali", "headline": "Senior Full-Stack Software Engineer",
            "location": "Casablanca, Morocco", "phone": "+212 6 12 34 56 78",
            "email": "youssef.benali@example.com",
            "links": ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
        },
        "summary": "Full-stack engineer with 6+ years building TypeScript, Next.js, and PostgreSQL web platforms.",
        "experience": [{
            "id": "e1", "role": "Senior Software Engineer", "company": "AtlasPay Technologies",
            "location": "Casablanca (Hybrid)", "period": "Jan 2023 – Present",
            "bullets": [
                "Architected an idempotent payment settlement pipeline using Next.js, Node.js, and PostgreSQL with 99.98% uptime.",
                "Cut p95 API latency by 42% (from 680ms to 395ms) using Redis caching and covering B-tree indexes.",
            ],
        }],
        "projects": [{"id": "p1", "name": "ZetaDocs CLI", "meta": "TypeScript · Open Source", "description": "JSON-to-PDF generator with ATS validation."}],
        "education": [{"id": "ed1", "degree": "M.Sc. in Computer Science", "school": "ENSIAS", "location": "Rabat", "period": "2015 – 2018", "details": "Graduated with honors."}],
        "skills": [{"group": "Backend", "items": ["Node.js", "PostgreSQL", "Redis", "AWS"]}],
        "languages": ["English (Fluent)", "French (Fluent)", "Arabic (Native)"],
        "certifications": [], "targetKeywordsMatched": [], "aiChanges": [],
    },
    "fr": {
        "language": "fr", "direction": "ltr",
        "basics": {
            "name": "Youssef Benali", "headline": "Ingénieur Logiciel Full-Stack Senior",
            "location": "Casablanca, Maroc", "phone": "+212 6 12 34 56 78",
            "email": "youssef.benali@example.com",
            "links": ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
        },
        "summary": "Ingénieur full-stack avec 6+ ans d’expérience (TypeScript, Next.js, PostgreSQL). Réduction de la latence de 42 %.",
        "experience": [{
            "id": "e1", "role": "Ingénieur Logiciel Senior", "company": "AtlasPay Technologies",
            "location": "Casablanca (Hybride)", "period": "Janv. 2023 – Présent",
            "bullets": [
                "Conception d’un pipeline de paiements idempotent traitant 2,4 M€/mois avec 99,98 % de disponibilité.",
                "Réduction de la latence API p95 de 42 % grâce à Redis et à des index B-tree.",
            ],
        }],
        "projects": [],
        "education": [{"id": "ed1", "degree": "Diplôme d’Ingénieur", "school": "ENSIAS", "location": "Rabat", "period": "2015 – 2018", "details": "Mention Très Bien."}],
        "skills": [{"group": "Compétences", "items": ["TypeScript", "Next.js", "PostgreSQL"]}],
        "languages": ["Français (Courant)", "Anglais (Courant)"],
        "certifications": [], "targetKeywordsMatched": [], "aiChanges": [],
    },
    "ar": {
        "language": "ar", "direction": "rtl",
        "basics": {
            "name": "يوسف بنعلي", "headline": "مهندس برمجيات متكامل أول (Full-Stack)",
            "location": "الدار البيضاء، المغرب", "phone": "+212 6 12 34 56 78",
            "email": "youssef.benali@example.com",
            "links": ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
        },
        "summary": "مهندس برمجيات متكامل بخبرة تزيد عن 6 سنوات في بناء منصات الويب باستخدام TypeScript وNext.js وPostgreSQL.",
        "experience": [{
            "id": "e1", "role": "مهندس برمجيات أول", "company": "AtlasPay Technologies",
            "location": "الدار البيضاء (عمل هجين)", "period": "يناير 2023 – الآن",
            "bullets": [
                "تصميم وتطوير نظام تسوية مدفوعات باستخدام Next.js وPostgreSQL بنسبة توفر 99.98%.",
                "خفض زمن استجابة API عند المئين p95 بنسبة 42% عبر Redis وفهارس B-tree.",
            ],
        }],
        "projects": [],
        "education": [{"id": "ed1", "degree": "ماجستير هندسة الحاسوب", "school": "ENSIAS", "location": "الرباط", "period": "2015 – 2018", "details": "التخرج بمرتبة الشرف."}],
        "skills": [{"group": "لغات البرمجة", "items": ["TypeScript", "Python", "SQL"]}],
        "languages": ["العربية (اللغة الأم)", "الفرنسية (طلاقة)", "الإنجليزية (طلاقة)"],
        "certifications": [], "targetKeywordsMatched": [], "aiChanges": [],
    },
}

CHECKS = {
    "en": ["Youssef Benali", "AtlasPay Technologies", "PostgreSQL", "youssef.benali@example.com", "99.98%", "github.com/ybenali", "+212 6 12 34 56 78"],
    "fr": ["Youssef Benali", "Ingénieur Logiciel", "Expériences", "disponibilité", "Réduction", "youssef.benali@example.com", "+212 6 12 34 56 78"],
    "ar": ["يوسف", "بنعلي", "مهندس", "الخبرات", "خبرة", "في", "PostgreSQL", "youssef.benali@example.com", "github.com/ybenali", "+212 6 12 34 56 78", "99.98"],
}

CASES = [("classic", "en"), ("modern", "fr"), ("modern", "ar"), ("classic", "ar"), ("compact", "en")]
all_ok = True
for tpl, lang in CASES:
    payload = json.dumps({"doc": DOCS[lang], "template": tpl, "vars": VARS}).encode("utf-8")
    req = urllib.request.Request(URL, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        pdf_bytes = resp.read()
    pdf_path = OUT / f"verify_{tpl}_{lang}.pdf"
    pdf_path.write_bytes(pdf_bytes)

    doc = pdfium.PdfDocument(str(pdf_path))
    w_mm = round(doc[0].get_size()[0] * 25.4 / 72, 1)
    h_mm = round(doc[0].get_size()[1] * 25.4 / 72, 1)
    doc[0].render(scale=1.6).to_pil().save(OUT / f"verify_{tpl}_{lang}_p1.png")
    ft = "\n".join(doc[i].get_textpage().get_text_range() for i in range(len(doc)))

    with pdfplumber.open(pdf_path) as p:
        pt = "\n".join((pg.extract_text() or "") for pg in p.pages)
    pua = len(re.findall(r'[\ue000-\uf8ff]', pt))
    bidi = len(re.findall(r'[\u202a-\u202e\u2066-\u2069]', ft))
    kws = CHECKS[lang]
    miss = [k for k in kws if k.lower() not in ft.lower()]
    kb = len(pdf_bytes) / 1024
    ok = (len(miss) == 0 and pua == 0 and bidi == 0 and kb < 100 and 209.5 <= w_mm <= 210.5 and 296.5 <= h_mm <= 297.5)
    if not ok:
        all_ok = False
    print(f"{'PASS' if ok else 'FAIL'} | {tpl:7s} {lang} | {len(doc)}p {w_mm}x{h_mm}mm | {kb:5.1f}KB | ats={len(kws)-len(miss)}/{len(kws)} miss={miss} | pua={pua} bidi={bidi}")

raise SystemExit(0 if all_ok else 1)
