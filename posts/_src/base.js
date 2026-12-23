// The real logo file, in one flat colour. Loaded from logo.js, written by the kit.
const logo = (w, c, style = "") => `<svg class="logo" style="width:${w}px;height:${(w * 102.89) / 516.26}px;${style}" viewBox="0 -1.34 516.26 102.89"><path fill="${c}" d="${LOGO_PATH}"/></svg>`;
const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(20261);
// A rough paper cut or worn edge around a box.
const rough = (x, y, w, h, j = 3, n = 9) => {
  const p = [], r = () => (rnd() - 0.5) * 2 * j;
  for (let i = 0; i <= n; i++) p.push([x + (w * i) / n + r(), y + r()]);
  for (let i = 1; i <= n; i++) p.push([x + w + r(), y + (h * i) / n + r()]);
  for (let i = n - 1; i >= 0; i--) p.push([x + (w * i) / n + r(), y + h + r()]);
  for (let i = n - 1; i > 0; i--) p.push([x + r(), y + (h * i) / n + r()]);
  return p.map((q) => q.map((v) => v.toFixed(1)).join()).join(" ");
};
const grain = (o = 0.14, f = 0, mode = "multiply") => `<div style="inset:0;background:url(../_kit/grain.png);mix-blend-mode:${mode};opacity:${o};pointer-events:none"></div>`;
// Sets a one-line title as large as its data-w allows.
const fitAll = () => document.querySelectorAll("[data-w]").forEach((e) => { e.style.whiteSpace = "nowrap"; const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width, z = parseFloat(getComputedStyle(e).fontSize); e.style.fontSize = Math.min(z, (z * e.dataset.w) / w) + "px"; });
document.fonts.ready.then(() => Promise.all([...document.fonts].map((f) => f.load().catch(() => 0)))).then(fitAll);
