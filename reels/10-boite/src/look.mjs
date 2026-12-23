// quick look at frames: node look.mjs out.png t1 t2 ... (contact sheet; mimics clip windows)
import {chromium} from "playwright"; import path from "node:path"; import {pathToFileURL,fileURLToPath} from "node:url";
const [o,...ts]=process.argv.slice(2),b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1080,height:1920}});p.on("pageerror",e=>console.log(e.message));p.on("console",m=>console.log(m.text()));
await p.goto(pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../index.html")).href);await p.waitForTimeout(1200);
for(const t of ts){await p.evaluate(t=>{__timelines.main.time(t);document.querySelectorAll(".clip").forEach(c=>{const s=+c.dataset.start;c.style.visibility=t>=s&&t<s+ +c.dataset.duration?"visible":"hidden"})},+t);await p.waitForTimeout(60);await p.screenshot({path:`${o}-${t}.png`});}
await b.close();
