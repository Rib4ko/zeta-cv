/**
 * Draws the pictures of the games from the drawings of the reels, into public/play.
 *   node scripts/play/art.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/play";
fs.mkdirSync(OUT, { recursive: true });
const round = (svg) => svg.replace(/-?\d+\.\d{2,}/g, (n) => String(Math.round(Number(n) * 10) / 10));

// ── Petit taxi: four cities, each with its own taxi ─────────────────────────
const page = fs.readFileSync("reels/1-taxi/index.html", "utf8");
const from = page.indexOf("/* ---------- inks");
const to = page.indexOf("/* ---------- build the driving posters");
const api = (tail) =>
  new Function("document", `${page.slice(from, to)}\n${tail}`)({ getElementById: () => ({ setAttribute() {} }) });
const taxiArt = api(`
  const drawWheel = wheel;
  wheel = () => "";
  return {
    C, BODY, wheel: (c) => drawWheel(100, c).replace("<g", '<g transform="translate(-20 -212)"'),
    taxi: (city) => taxi(city, { lug: false }),
    sky: (city) => { seed = 11; const c = C[city], s = SKY[city](c), scale = .9;
      return R(-60, 400, 1200, 900, c.sky) + s.far + R(-80, 1040, 1240, 80, c.land)
        + '<g transform="translate(0 1110) scale(' + (city === "tanger" ? .82 : 1) + ') translate(0 -1110)">' + s.left + '</g>'
        + '<g transform="translate(860 1110) scale(' + scale + ') translate(-860 -1110)">' + s.mark + '</g>'
        + R(-80, 1100, 1240, 900, c.road) + R(-80, 1086, 1240, 30, c.deep); },
  };`);
const svg = (box, body) => round(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`);
for (const city of Object.keys(taxiArt.C)) {
  const c = taxiArt.C[city];
  fs.writeFileSync(path.join(OUT, `city-${city}.svg`), svg("-60 500 1200 800", taxiArt.sky(city)));
  const clip = `<defs><clipPath id="bodyClip"><path d="${taxiArt.BODY}"/></clipPath></defs>`;
  const body = taxiArt.taxi(city).replace("<text ", '<text font-family="Inter,Arial,sans-serif" font-weight="700" ');
  fs.writeFileSync(path.join(OUT, `taxi-${city}.svg`), svg("-10 -100 990 500", clip + body));
  fs.writeFileSync(path.join(OUT, `wheel-${city}.svg`), svg("0 0 160 160", taxiArt.wheel(c)));
}

// ── Niveau 1: the promenade in Agadir, in pixels ────────────────────────────
const code = ["core.js", "actors.js", "world.js"].map((f) => fs.readFileSync(`reels/15-niveau/src/${f}`, "utf8")).join("\n");
const px = new Function(`${code};return {Buf,blit,puppet,LEGS,RUN,FAR,MID,NEAR,GATE,rect,RGB,cat,I,outline,GY,NT,SKYT,plat,disc};`)();
const save = (buf, name) => {
  const data = Buffer.alloc(buf.w * buf.h * 4);
  buf.d.forEach((c, i) => {
    if (!c) return;
    const [r, g, b] = px.RGB[c];
    data.set([r, g, b, 255], i * 4);
  });
  return sharp(data, { raw: { width: buf.w, height: buf.h, channels: 4 } }).png({ palette: true, compressionLevel: 9 }).toFile(path.join(OUT, name));
};

/** The part of the world the game shows, 240 x 190, with the ground at 162. */
const W = 240, H = 190, TOP = 70;
const back = px.Buf(W, H);
px.blit(back, px.FAR, 0, 0, { sx: 4, sy: px.SKYT + TOP, sw: W, sh: H });
px.blit(back, px.MID, 0, 96 - TOP, { sx: 60, sw: W });
px.blit(back, px.NEAR, 0, 0, { sx: 60 + 92, sy: px.NT + TOP, sw: W, sh: H });
px.cat(back, 128, 257 - TOP, 0.7, 1);

const GX = 190, ground = px.GY - TOP;
const closed = px.Buf(W, H);
px.blit(closed, back, 0, 0);
px.blit(closed, px.GATE, GX - 80, ground - 196);

// Open: the garden in the evening sun, and the pillars with the two leaves folded back.
const open = px.Buf(W, H);
px.blit(open, back, 0, 0);
px.rect(open, GX - 34, ground - 108, 68, 108, "y");
px.rect(open, GX - 34, ground - 60, 68, 60, "p");
px.disc(open, GX, ground - 62, 20, "W");
px.rect(open, GX - 34, ground - 46, 68, 46, "d");
px.rect(open, GX - 34, ground - 46, 68, 2, "D");
for (let i = 0; i < 44; i++) px.rect(open, GX - 5 - Math.round(i * 0.45), ground - 44 + i, 11 + Math.round(i * 0.9), 1, i % 9 === 0 ? "S" : "y");
for (const side of [0, 1]) {
  for (let i = 0; i < 3; i++) px.rect(open, side ? GX + 31 - i * 4 : GX - 34 + i * 4, ground - 104, 3, 104, i % 2 ? "n" : "P");
}
px.blit(open, px.GATE, GX - 57, ground - 196, { sx: 23, sw: 23, sh: 200 });
px.blit(open, px.GATE, GX + 30, ground - 196, { sx: 110, sw: 27, sh: 200 });

const sign = px.Buf(106, 34);
px.rect(sign, 1, 0, 104, 34, "K");
px.rect(sign, 0, 1, 106, 32, "K");
px.rect(sign, 1, 1, 104, 32, "Y");
px.rect(sign, 1, 1, 104, 1, "y");
px.rect(sign, 1, 32, 104, 1, "b");
px.rect(sign, 4, 4, 98, 26, "K");
px.rect(sign, 5, 5, 96, 24, "P");
for (let x = 8; x < 100; x += 8) for (const y of [2, 30]) px.rect(sign, x, y, 2, 1, "W");

/** Two lengths of platform, as in the Z of the logo. "off" is one that is still to come. */
const platform = (w, on) => {
  const b = px.Buf(w + 4, 14);
  px.plat(b, 2, 2, w, 10);
  if (!on) b.d = b.d.map((c) => (c === px.I.K ? px.I.P : c === px.I.y ? px.I.L : c === px.I.b ? px.I.P : c ? px.I.V : 0));
  return b;
};

const hero = (pose) => {
  const b = px.Buf(48, 60);
  px.puppet(b, 24, 58, pose);
  return b;
};
const UP = [8, -1, 12, -13];
const heroes = {
  stand: hero({ face: "ok", fa: [-3, 6, 0, 11], ba: [4, 5, 9, 3], bh: "cv1", hdy: 13 }),
  jump: hero({ face: "joy", legs: px.LEGS.jump, hy: -15, fa: [-7, -1, -10, -9], ba: UP, bh: "cv1", hdx: 5, hdy: 10 }),
  joy: hero({ face: "joy", fa: [-7, -2, -10, -12], ba: UP, bh: "cv1", hdx: 5, hdy: 10 }),
};
const swing = [[-6, 3, -9, 6], [-3, 5, -2, 9], [2, 5, 6, 8], [4, 4, 9, 3], [2, 5, 6, 8], [-3, 5, -2, 9]];
const run = px.Buf(48 * 6, 60);
for (let i = 0; i < 6; i++) {
  px.puppet(run, 48 * i + 22, 58, {
    face: "joy", lean: 2, legs: [px.RUN[i], px.RUN[(i + 3) % 6]], hy: -13 - (i % 3 === 1 ? 1 : 0),
    fa: swing[i], ba: [5, 4, 10, 2], bh: "cv1", hdx: 6, hdy: 12,
  });
}
await Promise.all([
  save(back, "street.png"), save(closed, "gate-closed.png"), save(open, "gate-open.png"), save(sign, "sign.png"), save(run, "hero-run.png"),
  ...[["long", 84], ["short", 36]].flatMap(([n, w]) => [save(platform(w, true), `bar-${n}.png`), save(platform(w, false), `bar-${n}-off.png`)]),
  ...Object.entries(heroes).map(([n, b]) => save(b, `hero-${n}.png`)),
]);
for (const f of fs.readdirSync(OUT)) console.log(f, fs.statSync(path.join(OUT, f)).size);
