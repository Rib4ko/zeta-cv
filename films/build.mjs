// node build.mjs 01 02 ...   wraps NN-name/film.html into NN-name/index.html and gathers its files
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const kit = fs.readFileSync("shared/kit.js", "utf8");
const media = Object.fromEntries(fs.readFileSync(".media/manifest.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l)).map((r) => [r.id, r.path]));
// {{logo:height}} in a film becomes the real logo from brand/, in the text colour of its parent
const logo = fs.readFileSync("../brand/zeta-cv-logo.svg", "utf8").match(/<path[^>]* d="([^"]+)"/)[1];
const withLogo = (s) => s.replace(/\{\{logo:(\d+)\}\}/g, (_, h) => `<svg class="logo" viewBox="0 -1.34 516.26 102.89" height="${h}" width="${Math.round(h * 5.018)}" style="display:block" fill="currentColor"><path d="${logo}"/></svg>`);
const ff = (...a) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a]);
const want = process.argv.slice(2);
for (const dir of fs.readdirSync(".").filter((d) => /^\d\d-/.test(d) && (!want.length || want.includes(d.slice(0, 2))))) {
  const { dur, music = [], sfx = [] } = JSON.parse(fs.readFileSync(`${dir}/sound.json`, "utf8"));
  const src = withLogo(fs.readFileSync(`${dir}/film.html`, "utf8")).replace("/*anas*/", () => fs.readFileSync("shared/anas.js", "utf8"));
  fs.mkdirSync(`${dir}/assets/sound`, { recursive: true });
  for (const m of new Set([...src.matchAll(/assets\/([\w./-]+\.(?:png|jpg|svg))/g)].map((x) => x[1])))
    if (fs.existsSync(`shared/${m}`)) fs.copyFileSync(`shared/${m}`, `${dir}/assets/${m}`);
  let audio = "";
  // music: [id, start, end, volume, offset in the track]
  music.forEach(([id, a, b, vol, off = 0], i) => {
    const d = +(b - a).toFixed(2), f = `assets/sound/music${i}.mp3`;
    ff("-stream_loop", "-1", "-i", media[id], "-ss", String(off), "-t", String(d), "-af", `afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, d - (b >= dur ? 1 : 0.04))}:d=${b >= dur ? 1 : 0.04}`, "-b:a", "192k", `${dir}/${f}`);
    audio += `<audio id="m${i}" src="${f}" data-start="${a}" data-duration="${d}" data-volume="${vol}" data-track-index="${10 + i}"></audio>\n`;
  });
  // sfx: [id or shared file, start, volume, max length, offset]
  sfx.forEach(([id, at, vol, max = 9, off = 0], i) => {
    const from = media[id] ?? `shared/sound/${id}.mp3`, f = `assets/sound/x${i}.mp3`;
    ff("-ss", String(off), "-i", from, "-t", String(Math.min(max, dur - at)), "-b:a", "192k", `${dir}/${f}`);
    const d = +(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${dir}/${f}`])).toFixed(2);
    audio += `<audio id="x${i}" src="${f}" data-start="${at}" data-duration="${Math.min(d, +(dur - at).toFixed(2))}" data-volume="${vol}" data-track-index="${20 + i}"></audio>\n`;
  });
  fs.writeFileSync(`${dir}/index.html`, `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden}
#root,#film{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}.a{position:absolute}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${dur}" data-width="1080" data-height="1920">
<div id="film" class="clip" data-start="0" data-duration="${dur}" data-track-index="0">
${src.replace(/<script>[\s\S]*<\/script>/, "").trim()}
</div>
${audio}</div>
<script>
const DUR = ${dur};
${kit}
${(src.match(/<script>([\s\S]*)<\/script>/) || [])[1].trim()}
</script></body></html>
`);
  fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ id: dir, name: dir }, null, 2));
  fs.copyFileSync("../video/hyperframes.json", `${dir}/hyperframes.json`);
  console.log("built", dir);
}
