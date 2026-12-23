// People drawn in the same flat manner as Khalid's portrait photo in the kit.
const SK = "#DDA27B", SD = "#C58B66", GR = "#8B8580", JK = "#4A4A52", JD = "#3A3A42";
const finger = (x, y, w, h, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${SK}" stroke="#B97E5A" stroke-width="2.5" transform="rotate(${r} ${x} ${y})"/>`;
export const hand = (x, y, flip = 1) => `<g transform="translate(${x} ${y}) scale(${flip} 1)">${[0, 1, 2, 3].map((i) => finger(-6 + (i % 3) * 3, i * 27, 66 - (i === 3 ? 12 : 0), 25, -4 + i * 3)).join("")}</g>`;
export const khalidHead = (p) => `<g id="${p}-head">
<path d="M122 170C122 108 156 88 200 88C244 88 278 108 278 170C280 236 246 284 200 284C154 284 120 236 122 170Z" fill="${SK}"/>
<path d="M252 108C272 122 278 140 278 170C280 236 246 284 200 284C196 284 192 283 188 283C236 268 262 220 252 108Z" fill="${SD}" opacity=".55"/>
<g fill="#fff"><ellipse id="${p}-wl" cx="167" cy="193" rx="15" ry="12"/><ellipse id="${p}-wr" cx="233" cy="193" rx="15" ry="12"/></g>
<g id="${p}-eyes" fill="#241712"><ellipse cx="167" cy="193" rx="7.5" ry="9"/><ellipse cx="233" cy="193" rx="7.5" ry="9"/></g>
<g id="${p}-brows" stroke="#6D6763" stroke-width="8" fill="none" stroke-linecap="round"><path d="M150 166q17-10 34-3"/><path d="M216 163q17-7 34 3"/></g>
<path d="M200 202q-7 24 7 27" stroke="#A96F4C" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M118 190C112 140 122 118 138 112C132 142 132 164 126 192Z" fill="${GR}"/><path d="M282 190C288 140 278 118 262 112C268 142 268 164 274 192Z" fill="${GR}"/>
<path d="M182 252q18 5 36 0" stroke="#8a4038" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M160 238q40-20 80 0q-10 9-40 6q-30 3-40-6Z" fill="#7D7772"/>
<g fill="none" stroke="#3A2F2A" stroke-width="6"><rect x="140" y="174" width="52" height="38" rx="9"/><rect x="208" y="174" width="52" height="38" rx="9"/><path d="M192 188h16M140 186l-16-5M260 186l16-5"/></g><path d="M150 118q18-16 44-17" fill="none" stroke="#F0C09C" stroke-width="8" stroke-linecap="round" opacity=".7"/></g>`;
const torso = `<path d="M10 1000C14 640 20 450 74 384C116 336 160 312 200 306C240 312 284 336 326 384C380 450 386 640 390 1000Z" fill="${JK}"/>
<path d="M326 384C380 450 386 640 390 1000H300C322 760 320 520 296 356Z" fill="${JD}"/>
<path d="M158 300L200 520L242 300C226 324 174 324 158 300Z" fill="#fff"/><path d="M168 250h64v56c-10 26-54 26-64 0Z" fill="${SD}"/>
<path d="M158 300L124 352L152 372L134 394L198 540L200 512ZM242 300L276 352L248 372L266 394L202 540L200 512Z" fill="#3F3F47" stroke="#2d2d34" stroke-width="3"/>
<circle cx="204" cy="584" r="8" fill="#26262c"/><circle cx="204" cy="664" r="8" fill="#26262c"/><path d="M256 474h64" stroke="#2d2d34" stroke-width="5"/><path d="M74 470C66 620 64 800 70 1000M322 470C330 620 334 800 330 1000" stroke="#2d2d34" stroke-width="5" fill="none"/>`;
export const khalidFront = (p) => `<g>${torso}${khalidHead(p)}</g>`;
export const khalidBack = `<g>
<path d="M66 420C20 300 10 190 34 96L86 104C80 190 96 260 128 330ZM334 420C380 300 390 190 366 96L314 104C320 190 304 260 272 330Z" fill="${JD}"/>
<path d="M36 104q-8-30 4-50l40 4q10 24 6 52ZM364 104q8-30-4-50l-40 4q-10 24-6 52Z" fill="${SK}"/><path d="M32 96h56v18h-56zM312 96h56v18h-56z" fill="#fff"/>
<path d="M22 1000C26 640 30 450 74 384C116 336 160 312 200 306C240 312 284 336 326 384C370 450 374 640 378 1000Z" fill="${JK}"/><path d="M326 384C370 450 374 640 378 1000H292C316 760 314 520 290 354Z" fill="${JD}"/>
<path d="M200 330V1000" stroke="#33333a" stroke-width="5"/><path d="M164 262h72v50c-20 18-52 18-72 0Z" fill="${SD}"/><path d="M146 318C168 338 232 338 254 318L250 292C230 312 170 312 150 292Z" fill="#fff"/>
<path d="M122 170C122 108 156 88 200 88C244 88 278 108 278 170C280 236 246 284 200 284C154 284 120 236 122 170Z" fill="${SK}"/>
<path d="M120 160C126 184 150 196 200 196C250 196 274 184 280 160C284 214 268 262 238 282C214 290 186 290 162 282C132 262 116 214 120 160Z" fill="${GR}"/><path d="M150 214q-4 30 14 56M180 220v58M216 220v58M250 214q4 30-14 56" stroke="#77716c" stroke-width="4" fill="none"/>
<path d="M112 176q-10 22 8 44M288 176q10 22-8 44" stroke="${SD}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M140 118q24-20 54-20" stroke="#F0C09C" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
// ---- the guard, asleep on his chair. 420 x 860
const G1 = "#26344A", G2 = "#1B2638", BR = "#C79A3E";
export const guardHead = (p) => `<g id="${p}-head">
<path d="M150 190h70v60c-16 22-54 22-70 0Z" fill="#A86F4E"/>
<path d="M112 120C110 190 126 252 186 254C246 252 262 190 258 120Z" fill="#C98A62"/><path d="M240 120C246 190 226 240 180 254C246 256 264 190 258 120Z" fill="#A86F4E" opacity=".7"/>
<path d="M112 150q-16-4-14 18q4 22 18 20ZM258 150q16-4 14 18q-4 22-18 20Z" fill="#B97A55"/>
<path d="M114 176C118 232 140 254 186 254C232 254 252 232 256 176C250 214 236 226 220 214C200 204 172 204 152 214C134 226 120 214 114 176Z" fill="#5d4335" opacity=".38"/>
<g><ellipse cx="152" cy="158" rx="16" ry="12" fill="#fff"/><g id="${p}-pupil"><circle cx="152" cy="159" r="7.5" fill="#1d120d"/><circle cx="149" cy="156" r="2.2" fill="#fff"/></g>
<g id="${p}-lid"><path d="M132 162C134 140 170 140 172 162C164 172 140 172 132 162Z" fill="#BE7F59"/><path d="M133 162q19 12 38 0" stroke="#3a2117" stroke-width="4.5" fill="none" stroke-linecap="round"/></g></g>
<path d="M200 162q19 12 38 0" stroke="#3a2117" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M198 160C202 142 236 142 240 160" stroke="#A86F4E" stroke-width="3" fill="none"/>
<path d="M134 176q16 9 34 2M204 178q16 6 32-2" stroke="#A86F4E" stroke-width="4" fill="none" stroke-linecap="round"/>
<path id="${p}-brow" d="M128 138q22-13 46-3" stroke="#2a1a13" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M198 135q24-9 46 4" stroke="#2a1a13" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M184 150C178 176 168 188 172 196C178 204 198 204 202 196C204 188 194 176 190 150" fill="#BE7F59"/><path d="M172 196q14 11 30 0" stroke="#8f5a3d" stroke-width="4" fill="none"/>
<path d="M140 222C156 202 176 204 186 210C196 204 216 202 232 222C214 228 198 226 186 221C174 226 158 228 140 222Z" fill="#2a1a13"/><ellipse cx="187" cy="234" rx="12" ry="6" fill="#5a2620"/>
<path d="M92 122C88 58 118 22 186 20C254 22 284 58 280 122C250 100 122 100 92 122Z" fill="${G1}"/><path d="M280 122C284 58 254 22 186 20C236 34 256 70 250 108Z" fill="${G2}"/>
<path d="M104 96C140 78 232 78 268 96L272 122C236 102 136 102 100 122Z" fill="#141c2a"/><path d="M96 124C130 96 242 96 276 124C258 146 236 128 186 128C136 128 114 146 96 124Z" fill="#0f141d"/><path d="M122 114q30-10 62-11" stroke="#4d5a70" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M186 44l9 17 19 3-14 13 4 19-18-9-18 9 4-19-14-13 19-3Z" fill="${BR}" stroke="#8A6322" stroke-width="2"/></g>`;
export const guard = (p) => `
<g stroke-linecap="round"><path d="M104 250C104 210 300 210 304 250L316 560H92Z" fill="none" stroke="#5a3418" stroke-width="20"/><path d="M96 560L80 850M314 560L330 850M126 590L118 800M286 590L294 800" stroke="#4a2a13" stroke-width="18"/><path d="M84 720H326" stroke="#4a2a13" stroke-width="11"/></g>
<g id="${p}-chest"><path d="M92 560C74 440 82 320 128 282C156 262 256 262 286 282C332 320 338 440 320 560Z" fill="${G1}"/><path d="M286 282C332 320 338 440 320 560H262C286 460 284 350 262 270Z" fill="${G2}"/>
<path d="M160 262L200 350L240 262C220 276 180 276 160 262Z" fill="#E9E4D6"/><path d="M192 282h18l10 80-18 24-18-24Z" fill="#101722"/>
<path d="M160 262L140 300L198 400L202 384ZM240 262L262 300L204 400L202 384Z" fill="#2f4059" stroke="#141c2a" stroke-width="3"/>${[430, 476, 522].map((y) => `<circle cx="214" cy="${y}" r="8" fill="${BR}"/>`).join("")}<rect x="238" y="352" width="54" height="17" rx="3" fill="${BR}"/>
<path d="M100 300C64 350 58 440 92 470C140 492 220 486 262 468L258 428C214 440 160 440 130 428C124 390 134 350 142 320Z" fill="${G1}" stroke="#141c2a" stroke-width="4"/><path d="M306 300C346 350 352 446 312 480C264 500 200 498 162 486L168 448C214 454 256 452 284 438C288 400 276 350 268 322Z" fill="${G2}" stroke="#101722" stroke-width="4"/>
<path d="M258 428q34-6 42 14q2 24-38 26ZM168 448q-34-4-40 14q0 22 34 24Z" fill="#C98A62"/></g>
<path d="M84 548H328V584H84Z" fill="#6b4220"/><path d="M132 640L142 820H196L204 640ZM214 640L222 820H276L290 640Z" fill="#101622"/>
<path d="M100 520H206L212 640C212 690 196 706 160 706C120 706 78 694 78 640Z" fill="#1d2536"/><path d="M212 520H312L342 640C342 694 300 706 262 706C226 706 212 690 212 640Z" fill="#161d2b"/><path d="M92 640C96 604 196 604 198 640" stroke="#33415a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M226 640C230 606 326 606 330 640" stroke="#27324a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M212 540V690" stroke="#0a0f18" stroke-width="5"/>
<path d="M124 808h68v30H92c-8-14 14-26 32-30ZM238 808h68c20 4 40 16 32 30H238Z" fill="#0c0c0e"/>${`<g id="${p}-nod">${guardHead(p).replaceAll(`${p}-head`, `${p}-h`)}</g>`}`;
// ---- visitors from behind, dark against the lit wall. 520 wide
export const back = ({ coat, hair, skin = "#6b4632", kind = "short", rim = "#a8674e", only }) => {
  const heads = {
    short: `<path d="M172 150C168 70 206 34 260 34C314 34 352 70 348 150C348 210 330 262 296 276H224C190 262 172 210 172 150Z" fill="${hair}"/><path d="M168 156q-16 30 8 56M352 156q16 30-8 56" stroke="${skin}" stroke-width="18" fill="none" stroke-linecap="round"/>`,
    bun: `<circle cx="260" cy="22" r="46" fill="${hair}"/><path d="M166 160C160 74 204 38 260 38C316 38 360 74 354 160C354 220 326 262 296 270H224C194 262 166 220 166 160Z" fill="${hair}"/><path d="M190 90q70 40 140 0M180 140q80 46 160 0" stroke="${rim}" stroke-width="4" opacity=".35" fill="none"/>`,
    veil: `<path d="M158 170C150 70 200 26 260 26C320 26 370 70 362 170C366 262 410 330 430 420C360 470 160 470 90 420C110 330 154 262 158 170Z" fill="${hair}"/><path d="M200 250C220 330 200 400 190 440M320 230C310 320 330 390 344 436" stroke="#000" opacity=".25" stroke-width="8" fill="none"/>`,
    curly: `<g fill="${hair}">${[[260, 90, 88], [180, 120, 56], [340, 120, 56], [172, 190, 52], [348, 190, 52], [220, 50, 52], [300, 50, 52], [220, 230, 54], [300, 230, 54], [260, 180, 90]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`,
    cap: `<path d="M172 150C170 210 190 262 224 276H296C330 262 350 210 348 150Z" fill="${hair}"/><path d="M168 156C160 66 204 30 260 30C316 30 360 66 352 156C300 172 220 172 168 156Z" fill="#33404f"/><path d="M220 158q40-26 80 0" fill="${hair}"/>`,
  };
  const rimL = kind === "veil" ? "" : `<path d="M186 96C202 56 232 40 268 40" fill="none" stroke="${rim}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
  const body = `<path d="M218 230h84v90h-84Z" fill="${skin}"/><path d="M20 1500V1100C16 620 20 460 70 390C110 340 190 330 222 304C240 322 280 322 298 304C330 330 410 340 450 390C500 460 504 620 500 1100V1500Z" fill="${coat}"/><path d="M70 390C110 340 190 330 222 304" stroke="${rim}" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/><path d="M96 520C88 700 90 900 96 1500M424 520C432 700 430 900 424 1500" stroke="#000" opacity=".3" stroke-width="8" fill="none"/>`;
  return only === "head" ? heads[kind] + rimL : only === "body" ? body : body + heads[kind] + rimL;
};
