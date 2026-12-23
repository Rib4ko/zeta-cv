// node raster.mjs in1.svg out1.png w h [in2 ...] : flat rasters with a transparent ground
import {chromium} from "playwright"; import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const a=process.argv.slice(2), b=await chromium.launch({channel:"chrome"});
for(let i=0;i<a.length;i+=4){const [s,o,w,h]=a.slice(i,i+4);const p=await b.newPage({viewport:{width:+w,height:+h}});
 await p.goto(pathToFileURL(path.resolve(s)).href);await p.waitForTimeout(150);await p.screenshot({path:o,omitBackground:true});await p.close();}
await b.close();
