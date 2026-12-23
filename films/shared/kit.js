// Everything on screen is a function of time, so every render is the same.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const E = {
  lin: (p) => p, in: (p) => p * p * p, out: (p) => 1 - (1 - p) ** 4,
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  back: (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2, hold: () => 0,
};
// K(t, [[time, value, easeIntoIt], ...]) : keyframes for a number
const K = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = "io"] = keys[i], [t0, v0] = keys[i - 1];
    if (t < t1) return v0 + (v1 - v0) * E[e]((t - t0) / (t1 - t0));
  }
  return keys.at(-1)[1];
};
const on2 = (t, fps = 12) => Math.floor(t * fps + 1e-4) / fps; // hold each drawing, like hand animation
const T = (el, { x = 0, y = 0, r = 0, s = 1, sx = s, sy = s } = {}) => { el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`; };
const show = (el, yes) => { el.style.visibility = yes ? "inherit" : "hidden"; };
const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // same n, same number
const write = (el, p) => { show(el, p > 0); el.style.clipPath = `inset(-20% ${100 - clamp(p) * 100}% -20% -5%)`; }; // left to right, like a hand
const draw = (path, p) => { path.style.strokeDasharray = "100 200"; path.style.strokeDashoffset = 100 - clamp(p) * 100; path.style.opacity = p > 0 ? 1 : 0; };
const film = (dur, render) => {
  const clock = { set t(v) { this._t = v; render(v); }, get t() { return this._t || 0; } };
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(clock, { t: 0 }, { t: dur, duration: dur, ease: "none" }, 0);
  render(0);
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
};
