"""
Makes every Nobda logo file: brand/, the site icons, the share picture and src/components/Logo.tsx.
  python scripts/logo.py
Needs Python with fonttools, and sharp from node_modules for the PNG files.
"""
import json
import pathlib
import subprocess

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND = ROOT / "brand"
APP = ROOT / "src/app"
INK = "#1c1c1e"

# The N, as five lines of text on a CV: (x, width) of each piece of a line. 88 wide, 100 high.
LINES = [
    [(0, 30), (68, 20)],
    [(0, 43), (68, 20)],
    [(0, 20), (28, 32), (68, 20)],
    [(0, 20), (45, 43)],
    [(0, 20), (58, 30)],
]
MARK = "".join(
    f"M{x + 7} {y}h{w - 14}a7 7 0 0 1 0 14h-{w - 14}a7 7 0 0 1 0-14z"
    for y, line in zip((0, 21.5, 43, 64.5, 86), LINES)
    for x, w in line
)


def letters(text: str, x: float) -> tuple[str, float]:
    """The other letters, in Inter SemiBold with capitals as high as the N."""
    font = TTFont(ROOT / "public/fonts/Inter-SemiBold.ttf")
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    scale = 100 / font["OS/2"].sCapHeight
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for char in text:
        glyph = glyphs[names[ord(char)]]
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x, 100)))
        x += glyph.width * scale - 1.2
    return pen.getCommands(), x


rest, right = letters("obda", 97)
width = round(right - 4, 2)
LOGO = MARK + rest
BOX = f"0 -5 {width} 107"


def logo(fill: str) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{BOX}" role="img" aria-label="Nobda"><path fill="{fill}" d="{LOGO}"/></svg>'


def icon(size: int, radius: float, height: float) -> str:
    k = size * height / 100
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><rect width="{size}" height="{size}" rx="{radius}" fill="{INK}"/>'
        f'<path fill="#fff" transform="translate({(size - 88 * k) / 2:.2f} {(size - 100 * k) / 2:.2f}) scale({k:.4f})" d="{MARK}"/></svg>'
    )


files = {
    BRAND / "nobda-logo.svg": logo(INK),
    BRAND / "nobda-logo-white.svg": logo("#fff"),
    BRAND / "nobda-icon.svg": icon(512, 115, 0.54),
    APP / "icon.svg": icon(32, 7, 0.69),
    ROOT / "src/components/Logo.tsx": f"""/** The Nobda logo. The N is drawn as lines of text on a CV, so the name has no other N. Takes the text colour. Made by scripts/logo.py. */
export function Logo({{ className }}: {{ className?: string }}) {{
  return (
    <svg viewBox="{BOX}" role="img" aria-label="Nobda" fill="currentColor" className={{className}}>
      <path d="{LOGO}" />
    </svg>
  );
}}
""",
}
for path, text in files.items():
    path.write_text(text + ("" if text.endswith("\n") else "\n"), encoding="utf-8", newline="\n")

TO_PNG = """
const sharp = require("sharp"), fs = require("fs");
const { logo, white, icon, square, tab, root } = JSON.parse(fs.readFileSync(0, "utf8"));
const svg = (s) => sharp(Buffer.from(s), { density: 600 });
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const save = (s, size, file) => svg(s).resize(size, size).png().toFile(root + "/" + file);
(async () => {
  await save(icon, 512, "brand/nobda-icon-512.png");
  await save(icon, 512, "public/icon-512.png");
  await save(square, 1080, "brand/nobda-social-1080.png");
  await save(square, 180, "src/app/apple-icon.png");
  await save(tab, 32, "brand/nobda-tab-32.png");
  for (const [s, file] of [[logo, "nobda-header-160x40.png"], [white, "nobda-header-white-160x40.png"]])
    await svg(s).resize(160, 40, { fit: "contain", background: clear }).png().toFile(root + "/brand/" + file);
  // An .ico file may hold a PNG.
  const png = await svg(tab).resize(32, 32).png().toBuffer();
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 32; head[7] = 32;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(root + "/src/app/favicon.ico", Buffer.concat([head, png]));
  // The share picture: only its logo is redrawn, the words under it stay.
  const share = root + "/src/app/opengraph-image.png";
  const name = await svg(logo).resize({ height: 72 }).png().toBuffer();
  const out = await sharp(fs.readFileSync(share)).composite([
    { input: { create: { width: 1200, height: 225, channels: 3, background: "#f2f2f7" } }, left: 0, top: 0 },
    { input: name, left: 90, top: 126 },
  ]).png().toBuffer();
  fs.writeFileSync(share, out);
})();
"""
subprocess.run(
    ["node", "-e", TO_PNG],
    input=json.dumps({"logo": logo(INK), "white": logo("#fff"), "icon": icon(512, 115, 0.54), "square": icon(512, 0, 0.46), "tab": icon(32, 7, 0.69), "root": ROOT.as_posix()}),
    text=True,
    check=True,
    cwd=ROOT,
)
print("viewBox", BOX)
