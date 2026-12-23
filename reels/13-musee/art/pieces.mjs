import * as P from "./people.mjs";
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// ---------- the terrible 2009 CV (640 x 820)
const starCols = ["#ff00c8", "#00b7ff", "#ffb300", "#28c840", "#ff3b1f", "#8a2be2"];
let stars = "", n = 0;
const st = (x, y) => (stars += `<text x="${x}" y="${y}" font-size="30" fill="${starCols[n++ % 6]}" text-anchor="middle" dominant-baseline="central" transform="rotate(${(n * 37) % 30 - 15} ${x} ${y})">★</text>`);
for (let i = 0; i < 19; i++) { st(20 + i * 33.3, 19); st(20 + i * 33.3, 801); }
for (let i = 1; i < 23; i++) { st(20, 19 + i * 34); st(620, 19 + i * 34); }
const word = (dx, dy, fill, extra = "") => `<text font-family="Impact" font-size="112" letter-spacing="1" fill="${fill}" ${extra} transform="translate(${dx} ${dy})"><textPath href="#arc" startOffset="50%" text-anchor="middle" textLength="560" lengthAdjust="spacingAndGlyphs">Curriculum Vitae</textPath></text>`;
const oldcv = `<style>
.p{position:relative;width:640px;height:820px;background:#FFFBD6;font-family:"Comic Sans MS";color:#0000d8;overflow:hidden}
.a{position:absolute;white-space:nowrap}.u{text-decoration:underline}
</style><div class="p">
<svg class="a" width="640" height="820" style="left:0;top:0"><defs><path id="arc" d="M52 214 Q320 66 588 214"/>
<linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="50" x2="590" y1="0" y2="0"><stop offset="0" stop-color="#ff1010"/><stop offset=".2" stop-color="#ff9a00"/><stop offset=".38" stop-color="#ffe600"/><stop offset=".56" stop-color="#1fc71f"/><stop offset=".76" stop-color="#1493ff"/><stop offset="1" stop-color="#b400ff"/></linearGradient></defs>
${stars}${word(9, 10, "#9a9a9a")}${word(0, 0, "url(#rb)", 'stroke="#3a0070" stroke-width="2.5"')}</svg>
<img class="a" src="../assets/photo-khalid.png" style="left:52px;top:238px;width:262px;height:158px;border:7px ridge #ff00c8">
<div class="a u" style="left:334px;top:238px;font-size:46px;line-height:50px;font-weight:700;color:#e8007c">Khalid<br>Benjelloun</div>
<div class="a u" style="left:336px;top:350px;font-size:33px;color:#008a1c;font-style:italic">Rabat</div>
<div class="a u" style="left:54px;top:414px;font-size:35px;font-weight:700;color:#e00000">Diplôme de comptabilité</div>
<div class="a u" style="left:54px;top:462px;font-size:28px">Institut Al Irfane – Rabat</div>
<div class="a u" style="left:54px;top:500px;font-size:28px;color:#8a00c2">2007 – 2009</div>
<div class="a u" style="left:0;width:640px;text-align:center;top:558px;font-size:44px;font-weight:700;color:#ff5a00;background:#7CFFF2;height:62px;line-height:58px;margin-left:42px;width:556px;border:4px double #ff00c8">Permis B (en cours)</div>
<div class="a u" style="left:54px;top:642px;font-size:30px;color:#0a7a00">Sage, Excel</div>
<div class="a u" style="left:54px;top:700px;font-size:46px;font-weight:700;color:#0000e0">Loisirs : internet</div>
<svg class="a" style="left:478px;top:628px" width="112" height="140" viewBox="0 0 112 140"><g stroke="#000" stroke-width="3"><rect x="8" y="8" width="96" height="76" rx="6" fill="#d8d2b8"/><rect x="18" y="18" width="76" height="54" fill="#0a5cff"/><path d="M30 104h52l14 22H16z" fill="#c9c2a4"/><path d="M46 84h20v18H46z" fill="#b5ae92"/></g><circle cx="42" cy="38" r="5" fill="#fff"/><circle cx="70" cy="38" r="5" fill="#fff"/><path d="M36 52q20 18 40 0" stroke="#fff" stroke-width="4" fill="none"/></svg>
</div>`;
// ---------- damask motif, half drop repeat 260 x 380
const leaf = (x, y, r, s) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C14 -16 18 -42 0 -66C-18 -42 -14 -16 0 0Z"/>`;
const half = `${leaf(0, 0, 0, 1.25)}${[28, 58, 92, 128].map((a, i) => leaf(0, 8 + i * 5, a, 1.05 - i * 0.14) + leaf(0, 8 + i * 5, -a, 1.05 - i * 0.14)).join("")}
<path d="M0 60C46 66 72 34 78 0C98 44 70 96 0 118C-70 96 -98 44 -78 0C-72 34 -46 66 0 60Z"/><circle cy="-104" r="9"/><path d="M0 -190C40 -160 96 -120 104 -60" fill="none" stroke="#fff" stroke-width="7"/><path d="M0 -190C-40 -160 -96 -120 -104 -60" fill="none" stroke="#fff" stroke-width="7"/>
${leaf(104, -56, 200, .6)}${leaf(-104, -56, 160, .6)}${leaf(60, -146, 80, .55)}${leaf(-60, -146, -80, .55)}`;
let dm = ""; for (const [x, y] of [[130, 190], [0, 0], [260, 0], [0, 380], [260, 380]]) dm += `<g transform="translate(${x} ${y})">${half}</g>`;
const svg = (w, h, inner, vb = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`;
const brassH = `<linearGradient id="bh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4614"/><stop offset=".18" stop-color="#F3D88C"/><stop offset=".4" stop-color="#C79A3E"/><stop offset=".78" stop-color="#7d5519"/><stop offset="1" stop-color="#4a2f0c"/></linearGradient><linearGradient id="bv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3b10"/><stop offset=".3" stop-color="#F3D88C"/><stop offset=".5" stop-color="#C79A3E"/><stop offset="1" stop-color="#4a2f0c"/></linearGradient>`;
const lamp = `<defs>${brassH}</defs><path d="M172 118C172 60 176 40 180 30M188 118C188 60 186 40 182 30" stroke="#4a2f0c" stroke-width="12" fill="none"/><path d="M176 118C176 64 178 44 181 30" stroke="#E6C06A" stroke-width="5" fill="none"/><rect x="156" y="96" width="50" height="24" rx="5" fill="url(#bh)"/>
<path d="M34 56H326L318 68H42Z" fill="#FFF3CF"/><rect x="26" y="14" width="308" height="44" rx="20" fill="url(#bh)"/><rect x="18" y="18" width="16" height="36" rx="6" fill="url(#bh)"/><rect x="326" y="18" width="16" height="36" rx="6" fill="url(#bh)"/><path d="M60 24h180" stroke="#fff" opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
const post = `<defs>${brassH}</defs><ellipse cx="80" cy="452" rx="76" ry="20" fill="#120805" opacity=".55"/><path d="M14 440C14 416 146 416 146 440C146 462 14 462 14 440Z" fill="url(#bv)"/><path d="M34 428C50 420 110 420 126 428" stroke="#fff" opacity=".5" stroke-width="3" fill="none"/><path d="M62 428q6-14 6-34h24q0 20 6 34Z" fill="url(#bv)"/><rect x="68" y="64" width="24" height="336" fill="url(#bv)"/><rect x="58" y="74" width="44" height="16" rx="7" fill="url(#bh)"/><rect x="60" y="112" width="40" height="11" rx="5" fill="url(#bh)"/><circle cx="80" cy="42" r="31" fill="#B0832F"/><path d="M80 11a31 31 0 0 1 0 62a40 40 0 0 0 0-62Z" fill="#7d5519"/><ellipse cx="69" cy="31" rx="10" ry="7" fill="#FFF0BD" transform="rotate(-30 69 31)"/>`;
const rope = `<path d="M6 14C130 210 490 210 614 14" fill="none" stroke="#0f1f1b" stroke-width="42"/><path d="M6 12C130 204 490 204 614 12" fill="none" stroke="#1F4A3F" stroke-width="34"/><path d="M6 7C130 194 490 194 614 7" fill="none" stroke="#3D7565" stroke-width="9" opacity=".8"/><path d="M6 12C130 204 490 204 614 12" fill="none" stroke="#12302a" stroke-width="34" stroke-dasharray="3 15" opacity=".55"/><rect x="-6" y="-10" width="34" height="46" rx="6" fill="#C79A3E" transform="rotate(38 10 14)"/><rect x="592" y="-10" width="34" height="46" rx="6" fill="#8A6322" transform="rotate(-38 610 14)"/>`;
let rad = `<rect x="0" y="0" width="520" height="24" rx="10" fill="#E2D8C0"/>`;
for (let i = 0; i < 9; i++) { const x = 14 + i * 55; rad += `<path d="M${x} 40Q${x} 14 ${x + 25} 14Q${x + 50} 14 ${x + 50} 40V286Q${x + 50} 306 ${x + 25} 306Q${x} 306 ${x} 286Z" fill="#CFC4AA"/><path d="M${x + 4} 44Q${x + 4} 20 ${x + 22} 20V300Q${x + 4} 300 ${x + 4} 280Z" fill="#EFE7D2"/><path d="M${x + 23} 52V270" stroke="#8c8068" stroke-width="7"/><path d="M${x + 50} 40V290" stroke="#8c8068" stroke-width="5"/>${i % 4 === 1 ? `<path d="M${x + 6} 250l10 6-4 20-8-4Z" fill="#8a5a3c"/>` : ""}`; }
rad += `<path d="M30 300v36M480 300v36" stroke="#9b9078" stroke-width="16"/><path d="M506 268h24v72" stroke="#9b9078" stroke-width="13" fill="none"/><circle cx="516" cy="262" r="17" fill="#6b1b22"/>`;
const vis = (o) => svg(520, 1500, P.back(o), "0 -40 520 1500");
const ped = `<defs><linearGradient id="pf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#EFE8D8"/><stop offset="1" stop-color="#D5CBB5"/></linearGradient></defs><ellipse cx="350" cy="792" rx="380" ry="22" fill="#120805" opacity=".5"/><path d="M596 60H664V770L596 790Z" fill="#9C8F78"/><rect x="60" y="60" width="540" height="730" fill="url(#pf)"/><path d="M60 60H600V84H60Z" fill="#8f836d" opacity=".55"/><path d="M596 60h68v20l-68 8Z" fill="#5f5545" opacity=".6"/>
<path d="M614 0H700V44L614 62Z" fill="#A89B82"/><rect x="0" y="0" width="618" height="62" fill="#F6F0E2"/><path d="M0 44H618V62H0Z" fill="#CFC4AC"/><path d="M604 700h96v80l-96 22Z" fill="#8f836d"/><rect x="24" y="700" width="582" height="102" fill="#E4DBC7"/><rect x="24" y="700" width="582" height="10" fill="#FBF7EC"/><path d="M100 330c60 50 90 160 80 300M520 110c-50 60-20 130-60 220M300 620c30-30 100-20 140-60" stroke="#b9ad95" stroke-width="3" fill="none" opacity=".6"/><path d="M60 640l22 16-8 30-14 4ZM588 62l12 26-16-10Z" fill="#b5a88f"/>`;
export default {
  lamp: { w: 360, h: 124, html: svg(360, 124, lamp) }, post: { w: 160, h: 480, html: svg(160, 480, post) }, rope: { w: 640, h: 190, html: svg(640, 190, rope, "-10 -10 640 190") },
  radiator: { w: 540, h: 350, html: svg(540, 350, rad) }, pedestal: { w: 700, h: 820, html: svg(700, 820, ped) },
  v1h: { w: 520, h: 1500, html: vis({ hair: "#2a1914", kind: "curly", only: "head" }) }, v1b: { w: 520, h: 1500, html: vis({ coat: "#2c4038", hair: "", only: "body" }) },
  v2: { w: 520, h: 1500, html: vis({ coat: "#3a2a3f", hair: "#1d120f" }) }, v3: { w: 520, h: 1500, html: vis({ coat: "#41362b", hair: "#7a5a35", kind: "veil" }) },
  v4: { w: 520, h: 1500, html: vis({ coat: "#263347", hair: "#1b1210", kind: "bun" }) }, v5: { w: 520, h: 1500, html: vis({ coat: "#4a2320", hair: "#1b1210", kind: "cap" }) }, v6: { w: 520, h: 1500, html: vis({ coat: "#2e2e33", hair: "#6f6a64" }) },
  test: { w: 1700, h: 1000, html: `<div style="background:#5a1720;width:1700px;height:1000px">${svg(1700, 1000, `<g transform="translate(0 40) scale(1)">${P.khalidFront("a")}</g><g transform="translate(400 40)">${P.khalidBack}</g><g transform="translate(820 40)">${P.guard("g")}</g><g transform="translate(1200 40) scale(.9)">${P.back({ coat: "#2c4038", hair: "#2a1914", kind: "curly" })}</g>`)}</div>` },
  oldcv: { w: 640, h: 820, s: 2, html: oldcv },
  damask: { w: 260, h: 380, html: `<svg width="260" height="380" style="background:#000"><g fill="#fff">${dm}</g></svg>` },
};
