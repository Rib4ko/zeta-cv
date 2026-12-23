// Builds ../index.html from template.txt: one list of events gives the typing, bubbles, ticks and key sounds.
// Run: node build/build.mjs
import fs from "node:fs";
const dir = new URL(".", import.meta.url);
let seed = 23;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r3 = (n) => Math.round(n * 1000) / 1000;

const keys = [], field = [{ t: 0, s: "" }], caps = [], chips = [], sounds = [];
const press = (t, k, pop = null, d = 0.085) => { keys.push({ t: r3(t), d, k, pop }); sounds.push(["key", t]); };

// "<" backspace, "^" caps on, "_" caps off, "😭" tapped in the suggestion strip, "|" short hesitation
function type(t, script, base) {
  let s = "", last = t;
  for (const c of script) {
    if (c === "|") { t += 0.13; continue; }
    if (c === "_") { caps.at(-1).b = r3(t - 0.02); continue; }
    last = t;
    if (c === "^") { press(t, "shift"); caps.push({ a: r3(t), b: 0 }); }
    else if (c === "<") { press(t, "back"); s = s.slice(0, -1); }
    else if (c === "😭") { press(t, "chip"); s += c; }
    else if (c === "?") { press(t, ".", "?", 0.2); t += 0.14; s += c; }
    else if (c === " ") { press(t, "space"); s += c; }
    else { press(t, c.toLowerCase(), c); s += c; }
    field.push({ t: r3(t), s });
    last = t;
    t += base * (0.62 + rnd() * 0.75) * (c === " " ? 1.25 : 1) * (c === "<" ? 1.6 : 1);
    if (c === "😭") t = Math.max(t, last + 0.15);
  }
  if (script.includes("😭")) chips.push({ a: r3(field.at(-1).t - (script.endsWith("😭😭") ? 0.4 : 0.24)), b: r3(last + 0.14), s: "😭" });
  return last + 0.15;
}
const send = (t) => { keys.push({ t: r3(t - 0.05), d: 0.11, k: "send", pop: null }); field.push({ t: r3(t), s: "" }); return r3(t); };

const at = {}, ticks = {}, head = [{ t: 0, s: "en ligne" }];
const Y = (id, t, two, blue) => { at[id] = r3(t); ticks[id] = [r3(t), r3(two), r3(blue)]; sounds.push(["pop", t]); };
const H = (id, t) => { at[id] = r3(t); };
const typing = (a, b) => head.push({ t: a, s: "écrit…" }, { t: b, s: "en ligne" });

// ---------- first half
let e = send(type(0.3, "ah chftha", 0.078)); Y("m2", e, e + 0.22, e + 0.5);
e = send(type(e + 0.16, "walakni||<<<kin l ^CV_ dyali 9dim |😭", 0.063)); Y("m3", e, e + 0.2, e + 0.42);
e = send(type(e + 0.14, "dyal 2023", 0.066)); Y("m4", e, e + 0.18, e + 0.34);
typing(r3(e + 0.3), r3(e + 0.78)); H("m5", e + 0.78);
typing(r3(e + 0.98), r3(e + 1.85)); H("m6", e + 1.85);
let q = send(type(at.m6 + 0.55, "bsse7?", 0.085)); Y("m7", q, q + 0.16, q + 0.3);
typing(r3(q + 0.36), r3(q + 0.62)); typing(r3(q + 0.86), r3(q + 1.2)); H("m8", q + 1.2);
const A = r3(Math.round((at.m8 + 1.5) * 30) / 30);

// ---------- app
const app = { in: A, tap: A + 0.3, paste: A + 0.8, press1: A + 1.8, design: A + 1.95, zoom: A + 2.1, out: A + 3.3, done: A + 3.56, zoom2: A + 4.15, press2: A + 4.75 };
for (const k in app) app[k] = r3(app[k]);
sounds.push(["click", app.press1], ["click", app.press2]);
const B = r3(Math.round((app.press2 + 0.25) * 30) / 30);

// ---------- second half
Y("m9", B + 0.2, B + 0.6, B + 1.2);
e = send(type(B + 0.45, "chouf", 0.085)); Y("m10", e, e + 0.14, e + 0.26);
typing(r3(e + 0.34), r3(e + 0.72)); H("m11", e + 0.72);
typing(r3(e + 0.86), r3(e + 1.36)); H("m12", e + 1.36);
typing(r3(e + 1.5), r3(e + 2.0)); H("m13", e + 2.0);
const J = r3(Math.round((at.m13 + 0.9) * 30) / 30); // Thursday: the recording jumps
e = send(type(J + 0.25, "khoya", 0.075)); Y("m15", e, e + 0.2, e + 0.4);
e = send(type(e + 0.12, "3ayto liya |😭😭", 0.062)); Y("m16", e, e + 0.16, e + 0.32);
e = send(type(e + 0.12, "entretien nhar tnin", 0.055)); Y("m17", e, e + 0.16, e + 0.3);
typing(r3(e + 0.34), r3(e + 0.8)); H("m18", e + 0.8); sounds.push(["chime", at.m18]);
typing(r3(e + 1.05), r3(e + 1.85)); H("m19", e + 1.85);
const L = at.m19 + 0.85; // clipboard chip, one tap, send
chips.push({ a: r3(L - 0.45), b: r3(L + 0.12), s: "link" });
press(L, "chip"); field.push({ t: r3(L), s: "Zeta CV" });
e = send(L + 0.35); Y("m20", e, e + 0.45, e + 1.15);
const D = r3(Math.ceil((at.m20 + 3.05) * 30) / 30);

const clock = [[0, "22:47", 23], [at.m4 - 0.6, "22:48", 23], [A, "22:49", 23], [app.design, "22:51", 22], [B, "22:52", 22], [J, "16:12", 64], [at.m18 - 0.3, "16:13", 64]];

// ---------- sound: each file's peak lands one frame after the picture
const F = 1 / 30, rates = [1, 1.08, 0.93, 1.14, 0.97, 1.04, 0.89, 1.11];
let n = 0, p = 0, html = "";
const tag = (id, src, t, d, v, tr, rate) => `<audio id="${id}" src="assets/sfx/${src}" data-start="${r3(Math.max(0, t))}" data-duration="${d}" data-volume="${v}" data-track-index="${tr}"${rate ? ` data-playback-rate="${rate}"` : ""}></audio>\n`;
for (const [k, t] of sounds.sort((a, b) => a[1] - b[1])) {
  if (k === "key") { const r = rates[(n * 5) % 8]; html += tag(`key-${n}`, "key-press.mp3", t + F - 0.077 / r, 0.2, r3(0.6 + rnd() * 0.25), 20 + (n % 8), r); n++; }
  if (k === "pop") { const r = [1, 1.05, 0.96][p % 3]; html += tag(`pop-${p}`, "msg-pop.mp3", t + F - 0.033 / r, 0.5, 0.32, 30 + (p % 3), r); p++; }
  if (k === "click") html += tag(`click-${p}`, "click-soft.mp3", t + F - 0.072, 0.36, 0.8, 34), p++;
  if (k === "chime") html += tag("chime", "notif-chime.mp3", t + F - 0.038, 0.71, 0.6, 35);
}
html += `<audio id="bgm" src="assets/sfx/northafrican-hiphop.wav" data-start="${A}" data-duration="${r3(D - A)}" data-volume="0.9" data-fade-out="0.6" data-track-index="40"></audio>\n`;

const data = { D, A, B, J, keys, field, caps, chips, at, ticks, head, clock, app };
const out = fs.readFileSync(new URL("template.txt", dir), "utf8")
  .replaceAll("%D%", D).replaceAll("%A%", A).replaceAll("%AD%", r3(B - A)).replace("%AUDIO%", () => html).replace("%DATA%", () => JSON.stringify(data));
fs.writeFileSync(new URL("../index.html", dir), out);
console.log({ D, A, B, J, at, app, keys: n });
