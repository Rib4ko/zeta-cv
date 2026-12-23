// quick look: node art/look.mjs out.png t1,t2,... [scale]   (draws index.html at given times with plain Chrome)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const require = createRequire(path.resolve('../../package.json')); const { chromium } = require('playwright');
const [,, out, ts, sc] = process.argv; const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +(sc || .4) });
await p.route('**/gsap.min.js', r => r.fulfill({ path: 'art/gsap.min.js', contentType: 'text/javascript' })); await p.route('**/*.{wav,mp3}', r => r.abort());
await p.goto('file:///' + path.resolve('index.html').replace(/\\/g, '/')); await p.waitForFunction(() => [...document.images].every(i => i.complete));
await p.evaluate(async () => { window.__timelines.main.seek(.01); await Promise.all([...document.images].map(i => i.decode())); });
fs.mkdirSync('art/look', { recursive: true }); const fl = [];
for (const t of ts.split(',')) { await p.evaluate(t => { window.__timelines.main.seek(t, false); document.querySelectorAll('.clip').forEach(c => { const s = +c.dataset.start; c.style.visibility = t >= s && t < s + +c.dataset.duration ? 'visible' : 'hidden'; }); }, +t); const f = `art/look/${t}.png`; await p.screenshot({ path: f }); fl.push(f); }
await b.close(); if (out != '-') execFileSync('python', ['art/sheet.py', out, ...fl]);
