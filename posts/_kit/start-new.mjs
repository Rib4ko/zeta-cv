// The first screen as a new visitor sees it. Run from the repo root: node posts/_kit/start-new.mjs
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" }), url = "http://localhost:3000";
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR" });
await c.addCookies([{ name: "zeta_cv_lang", value: "fr", url }]);
const p = await c.newPage();
await p.goto(url, { waitUntil: "networkidle" });
await p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
await p.waitForTimeout(2500);
await p.screenshot({ path: "posts/_kit/app/1-start.png" });
await b.close();
