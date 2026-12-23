import fs from "fs"; const r = f => fs.readFileSync(new URL("src/" + f, import.meta.url), "utf8");
const logo = fs.readFileSync(new URL("../_shared/logo/zeta-cv-logo-white.svg", import.meta.url), "utf8").match(/ d="([^"]+)"/)[1];
const A = [ // id, file, start, dur, vol, rate, media-start
  ["bgm", "street-brass.wav", 0, 23.2, .55, 1, 0], ["motor", "motor-tricycle.mp3", 0, 2.8, .5, 1, 0],
  ["beep1", "reverse-beep.wav", .15, .32, .32, 1, 0], ["beep2", "reverse-beep.wav", 1.06, .32, .32, 1.03, 0], ["beep3", "reverse-beep.wav", 1.99, .32, .32, .98, 0],
  ["brake", "brake-squeak.mp3", 2.64, 1.2, .55, 1, 0], ["whistle", "whistle.wav", 2.98, .35, .3, 1, .2],
  ["click", "click.mp3", 10.94, .36, .5, 1, 0], ["clack", "heavy-clack.mp3", 14.82, .95, .7, 1, 0]];
const audio = A.map(([id, f, s, d, v, p, m], i) => `<audio id="${id}" class="clip" src="assets/${f}" data-start="${s}" data-duration="${d}" data-volume="${v}" data-track-index="${i + 2}"${p !== 1 ? ` data-playback-rate="${p}"` : ""}${m ? ` data-media-start="${m}"` : ""}${id === "bgm" ? ' data-fade-out="0.6"' : ""}></audio>`).join("\n");
fs.writeFileSync(new URL("index.html", import.meta.url), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Zeta CV reel 7: 3essas</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
html,body{margin:0;background:#6E7480}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;background:#6E7480;font-family:"Archivo Black",Inter,sans-serif}
#stage{position:absolute;left:0;top:0;width:1080px;height:1920px;display:block}
#src{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0}
</style></head><body>
<!-- built by build.mjs from src/*.js: edit those, then run: node build.mjs -->
<div id="root" data-composition-id="main" data-start="0" data-duration="23.2" data-width="1080" data-height="1920">
<div id="src" data-layout-ignore aria-hidden="true"><img id="im-long" src="assets/parking-long.png" alt=""><img id="im-fit" src="assets/parking-fit.png" alt=""><img id="im-off" src="assets/sara-onepage-off.png" alt=""><img id="im-on" src="assets/sara-onepage-on.png" alt=""></div>
<canvas id="stage" width="1080" height="1920" role="img" aria-label="Un gardien de parking en gilet jaune gare un CV géant dans une place d’une page"></canvas>
${audio}
</div>
<script>
const LOGO = "${logo}";
const ROWS = ${r("rows.json")};
${r("iso.js")}
${r("people.js")}
${r("street.js")}
${r("film.js")}
</script></body></html>`);
