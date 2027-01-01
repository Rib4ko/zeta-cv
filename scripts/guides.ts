/**
 * Makes the PDF and the picture of every example CV, with the app's own PDF maker.
 *   npx vite-node scripts/guides.ts [http://127.0.0.1:3000 [cv-commercial cv-chauffeur …]]
 * Needs the app running, and Python with pypdfium2 and Pillow for the pictures.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { varsAtScale } from "../src/lib/autofit";
import { GUIDES } from "../src/lib/guides";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const only = process.argv.slice(3);
const out = path.join(__dirname, "../public/exemples");
fs.mkdirSync(out, { recursive: true });

const TO_PICTURE = `
import sys, pypdfium2 as pdfium
for name in sys.argv[1:]:
    pdf = pdfium.PdfDocument(name + ".pdf")
    if len(pdf) != 1: raise SystemExit(f"{name} has {len(pdf)} pages")
    page = pdf[0]
    page.render(scale=2000 / page.get_width()).to_pil().convert("RGB").resize((1000, 1414), 1).save(name + ".webp", quality=82, method=4)
`;

const files = await Promise.all(
  GUIDES.filter(({ example }) => !only.length || only.includes(example.file)).map(async ({ example: { doc, template, file } }) => {
    // As spacious as the app goes. These CVs are short enough for one page.
    const body = JSON.stringify({ doc, template, vars: { ...varsAtScale(1, template), fs: 10.6, sg: 14, eg: 10 } });
    const res = await fetch(`${base}/api/export-pdf`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
    if (!res.ok) throw new Error(`${file}: ${res.status} ${await res.text()}`);
    fs.writeFileSync(path.join(out, `${file}.pdf`), Buffer.from(await res.arrayBuffer()));
    return path.join(out, file);
  })
);
execFileSync("python", ["-c", TO_PICTURE, ...files], { stdio: "inherit" });
for (const file of fs.readdirSync(out)) console.log(file, `${Math.round(fs.statSync(path.join(out, file)).size / 1024)} KB`);
