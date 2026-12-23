// node build.mjs : puts src/*.js into index.html
import fs from "fs"; const r = f => fs.readFileSync(new URL("src/" + f, import.meta.url), "utf8"), DUR = 21.5;
const logo = fs.readFileSync(new URL("../_shared/logo/zeta-cv-logo.svg", import.meta.url), "utf8").match(/ d="([^"]+)"/)[1];
const A = [ // id, file, start, dur, vol, rate, media-start, fade-out
  ["drums1", "stadium-drums.wav", 0, 3.72, .62, 1, 0, .45], ["drums2", "stadium-drums.wav", 5.72, 5.9, .13, 1, 5.72, .1], ["drums3", "stadium-drums.wav", 11.62, 9.88, .62, 1, 3.34, .6],
  ["clap1", "crowd-clap.wav", 1.38, .35, .6, 1], ["clap2", "crowd-clap.wav", 1.6, .35, .5, .94], ["clap3", "crowd-clap.wav", 3.28, .35, .5, .88],
  ["wh1", "whistle.wav", 3.87, .5, .2, .92, .06], ["wh2", "whistle.wav", 4.32, .62, .24, .78, .06], ["wh3", "whistle.wav", 4.78, .55, .22, 1.06, .06], ["wh4", "whistle.wav", 5.2, .6, .17, .7, .06],
  ["tap1", "click-soft.mp3", 7.98, .36, .4, 1], ["tap2", "click-soft.mp3", 8.45, .36, .45, .94],
  ["cheer", "crowd-cheer.mp3", 11.0, 4.2, .6, 1, .35, 1.4],
  ["clap4", "crowd-clap.wav", 13.22, .35, .5, 1.05], ["clap5", "crowd-clap.wav", 14.95, .35, .6, .97], ["clap6", "crowd-clap.wav", 15.17, .35, .5, 1.03],
  ["cloth", "cloth-snap.mp3", 16.86, .82, .8, .95, .22]];
const audio = A.map(([id, f, s, d, v, p = 1, m = 0, fo = 0], i) => `<audio id="${id}" class="clip" src="assets/${f}" data-start="${s}" data-duration="${d}" data-volume="${v}" data-track-index="${i + 2}"${p !== 1 ? ` data-playback-rate="${p}"` : ""}${m ? ` data-media-start="${m}"` : ""}${fo ? ` data-fade-out="${fo}"` : ""}></audio>`).join("\n");
const imgs = [["im-same", "ronda-same"], ["im-tifo", "tifo"], ["im-job", "amine-job"], ["im-job2", "amine-job-2"], ...["imane", "ligne", "guichet", "barber-casablanca", "taxi-rabat", "musee", "copier-vente"].map(n => ["pg-" + n, "pg-" + n])];
fs.writeFileSync(new URL("index.html", import.meta.url), `<!doctype html>
<html lang="ar-Latn"><head><meta charset="utf-8"><title>Zeta CV reel 12: Tifo</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
@font-face{font-family:IB;font-weight:700;src:url("assets/Inter-Bold.ttf")}
html,body{margin:0;background:#8E8A84}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;background:#8E8A84}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;display:block}
#src{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0}
</style></head><body>
<!-- built by build.mjs from src/*: edit those, then run: node build.mjs -->
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
<div id="src" data-layout-ignore aria-hidden="true">${imgs.map(([i, f]) => `<img id="${i}" src="assets/${f}.png" alt="">`).join("")}</div>
<canvas id="stage" width="1080" height="1920" role="img" aria-label="Une tribune entière tient des feuilles qui forment des lettres : NEFS L CV, LKOLCHI?, KOL OFFRE, CV DYALHA, puis une banderole Zeta CV, Créer mon CV, Lien en bio"></canvas>
${audio}
</div>
<script>
const DUR = ${DUR}, LOGO = "${logo}", LET = ${r("letters.json")};
${["people.js", "stand.js", "amine.js", "film.js"].map(r).join("\n")}
</script></body></html>`);
