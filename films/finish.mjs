// node finish.mjs 01 02 ... : level the sound of renders/NN-*.mp4 to -15 LUFS, save in videos/ten, make a one-frame-a-second sheet
import { spawnSync } from "node:child_process"; import fs from "node:fs";
const ff = (...a) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-y", ...a], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr.slice(-600)); return r.stderr; };
for (const n of process.argv.slice(2)) {
  const f = fs.readdirSync("renders").find((x) => x.startsWith(n + "-") && x.endsWith(".mp4")), out = `../videos/ten/${f}`, base = "loudnorm=I=-15:TP=-1.5:LRA=11";
  const m = JSON.parse(ff("-i", `renders/${f}`, "-af", `${base}:print_format=json`, "-f", "null", "-").match(/\{\s*"input_i"[\s\S]*?\}/)[0]);
  ff("-i", `renders/${f}`, "-c:v", "copy", "-af", `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000,alimiter=limit=0.7:level=false:attack=1:release=60`, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out);
  ff("-ss", "0.5", "-i", out, "-vf", "fps=1,scale=208:-1,tile=9x3:padding=4:color=white", "-frames:v", "1", `.media/sheet-${n}.jpg`);
  const e = ff("-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"), last = e.slice(e.lastIndexOf("Summary"));
  console.log(f, e.match(/Duration: ([\d:.]+)/)[1], e.match(/\d{3,4}x\d{3,4}/)[0], last.match(/I:\s+(\S+) LUFS/)[1], "LUFS peak", last.match(/Peak:\s+(\S+)/)[1], (fs.statSync(out).size / 1e6).toFixed(1) + "MB");
}
