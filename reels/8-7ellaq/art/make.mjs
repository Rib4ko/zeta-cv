// node art/make.mjs [names]  -> art/raw/*.png , then  python art/paint.py [names]
import {chromium} from '../../../node_modules/playwright/index.mjs';import fs from 'fs';import path from 'path';
import {pieces} from './pieces.mjs';
const only=process.argv.slice(2);const root=path.resolve('.').replace(/\\/g,'/');
const list=pieces();fs.writeFileSync('art/raw/jobs.json',JSON.stringify(list.map(({n,w,h,paint})=>({n,w,h,paint}))));
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage();
for(const j of list){if(only.length&&!only.includes(j.n))continue;await p.setViewportSize({width:j.w,height:j.h});
 fs.writeFileSync('art/raw/_.html',`<meta charset=utf-8><style>@font-face{font-family:Dub;src:url(file:///${root.replace(/ /g,'%20')}/assets/fonts/DUBAI-BOLD.TTF)}@font-face{font-family:Ald;src:url(file:///${root.replace(/ /g,'%20')}/assets/fonts/aldhabi.ttf)}*{margin:0}body{background:transparent}</style><svg xmlns="http://www.w3.org/2000/svg" width="${j.w}" height="${j.h}" viewBox="0 0 ${j.w} ${j.h}">${j.svg}</svg>`);
 await p.goto(`file:///${root}/art/raw/_.html`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`art/raw/${j.n}.png`,omitBackground:true});console.log(j.n)}
await b.close();
