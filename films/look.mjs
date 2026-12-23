// node look.mjs NN t,t,t [cols]  -> .media/look-NN.jpg, the chosen frames on one sheet
import { execSync, execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const [nn, times, cols = 5] = process.argv.slice(2), n = times.split(",").length;
const dir = fs.readdirSync(".").find((d) => d.startsWith(nn + "-"));
const out = execSync(`npx hyperframes snapshot --at ${times}`, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const sheet = path.dirname(out.match(/[A-Z]:[^\n]*frame-00[^\n]*\.png/)[0]);
const files = fs.readdirSync(sheet).filter((f) => f.startsWith("frame-")).sort().slice(0, n).map((f) => path.join(sheet, f));
const g = files.map((_, i) => `[${i}]scale=380:-1[v${i}]`).join(";") + ";" + files.map((_, i) => `[v${i}]`).join("") + `xstack=inputs=${n}:fill=white:layout=` + files.map((_, i) => `${(i % cols) * 386}_${Math.floor(i / cols) * 682}`).join("|");
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", g, "-frames:v", "1", "-q:v", "3", `.media/look-${nn}.jpg`]);
console.log("look", nn, n);
