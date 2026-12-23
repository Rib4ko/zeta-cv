/* Cut-paper drawing kit for the couscous table. Everything is seen from straight above.
   Every function returns an SVG string. Hands point up (-y) with the wrist at 0,0. */
(function () {
  function rng(seed) {
    let a = seed * 7919 + 13;
    return () => { a = (a * 16807 + 11) % 2147483647; return a / 2147483647; };
  }
  const f1 = (n) => Math.round(n * 10) / 10;
  const poly = (p, fill, x = "") => `<polygon points="${p.map((q) => f1(q[0]) + "," + f1(q[1])).join(" ")}" fill="${fill}" ${x}/>`;
  /* scissor-cut round shape: a many-sided polygon with small uneven facets */
  function blob(cx, cy, rx, ry, n, j, seed) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + (r() - 0.5) * 0.5) / n) * Math.PI * 2, k = 1 + (r() - 0.5) * j;
      out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return out;
  }
  const line = (d, c, w, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  /* lifted paper: outer group carries the shadow so it never turns with the object */
  const lift = (s, cls = "sh") => `<g class="${cls}">${s}</g>`;
  const at = (x, y, r, s, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`;

  /* ---------- hands ---------- */
  const SKIN = {
    a: ["#C98B5F", "#A96E46", "#EBC3A2"], b: ["#E3AF84", "#C48B61", "#F7DCC4"],
    c: ["#A86B43", "#875131", "#D9AC8A"], d: ["#D69A6C", "#B3784C", "#F0CDAF"], e: ["#BD7F54", "#99613B", "#E5BB9A"],
  };
  function finger(d, w, k) { /* own darker edge on the lower right, so overlapping fingers separate */
    return line(d, k[1], w, 'transform="translate(5 5)"') + line(d, k[0], w);
  }
  function nail(x, y, r, k, col, w = 17, h = 22) {
    return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${w * 0.42}" transform="translate(${x} ${y}) rotate(${r})" fill="${col || k[2]}"/>`;
  }
  const spoonArt = (load) => `
    <path d="M10 -28 L-8 -30 L-27 -262 L-13 -264 Z" fill="#C9C4B4"/>
    <path d="M10 -28 L2 -29 L-20 -263 L-13 -264 Z" fill="#8F8B7E"/>
    ${poly(blob(-30, -312, 39, 57, 20, 0.03, 5), "#D9D5C6")}
    ${poly(blob(-28, -309, 29, 45, 18, 0.03, 6), "#A9A594")}
    ${load ? `<g class="load">${poly(blob(-31, -315, 31, 41, 13, 0.16, 7), "#EBC46A")}${poly(blob(-37, -324, 17, 22, 9, 0.2, 8), "#F6DB92")}<circle cx="-18" cy="-300" r="9" fill="#D9A067"/></g>` : ""}`;
  const hennaBack = `
    <g fill="none" stroke="#7B2D1C" stroke-width="5" stroke-linecap="round">
      <circle cx="6" cy="-68" r="20"/><path d="M6 -98 V-112 M36 -68 H50 M-24 -68 H-38 M6 -38 V-24 M27 -89 L37 -99 M-15 -89 L-25 -99 M27 -47 L37 -37 M-15 -47 L-25 -37"/>
    </g><circle cx="6" cy="-68" r="8" fill="#7B2D1C"/>`;
  function hand(o) {
    const k = SKIN[o.skin || "a"], hen = o.henna, tip = "#7B2D1C";
    const tipLine = (d, w) => (hen ? line(d, tip, w) : "");
    let s = `<path d="M-46 90 L-42 30 L-64 -28 L-60 -82 L-34 -122 L22 -134 L62 -112 L84 -62 L74 -8 L46 34 L46 90 Z" fill="${k[1]}" transform="translate(5 5)"/>
      <path d="M-46 90 L-42 30 L-64 -28 L-60 -82 L-34 -122 L22 -134 L62 -112 L84 -62 L74 -8 L46 34 L46 90 Z" fill="${k[0]}"/>`;
    s += finger("M66 -58 L62 -104 L36 -128", 34, k) + tipLine("M40 -124 L36 -128", 34);
    s += finger("M50 -88 L46 -140 L18 -158", 37, k) + tipLine("M23 -155 L18 -158", 37);
    s += finger("M28 -104 L30 -166 L4 -186", 39, k) + tipLine("M9 -182 L4 -186", 39);
    if (hen) s += hennaBack;
    s += `<g class="spoon">${spoonArt(o.load !== false)}</g>`;
    s += finger("M2 -112 L14 -176 L-12 -226", 38, k) + tipLine("M-9 -220 L-12 -226", 38) + nail(-11, -229, -28, k, o.nail);
    s += finger("M-42 -48 L-66 -118 L-40 -190", 42, k) + tipLine("M-43 -182 L-40 -190", 42) + nail(-39, -192, 20, k, o.nail, 20, 25);
    s += line("M40 -112 q8 -6 14 1", k[1], 4) + line("M14 -124 q8 -6 16 -1", k[1], 4) + line("M62 -84 q8 -3 11 4", k[1], 4);
    if (o.ring) s += line("M-6 -150 L26 -146", "#E9B949", 9) + `<circle cx="9" cy="-150" r="9" fill="#C8375A"/>`;
    return s;
  }
  function flatHand(o) { /* spread 0 = fingers together (a sweep, a resting hand), 1 = thrown open */
    const k = SKIN[o.skin || "a"], sp = o.spread, hen = o.henna, tip = "#7B2D1C";
    const F = [[-47, -104, 128, -1.5], [-15, -116, 150, -0.45], [18, -114, 139, 0.55], [49, -98, 108, 1.6]];
    let s = "", palm = `M-44 90 L-42 30 L-66 -24 L-68 -96 L-40 -130 L24 -134 L64 -112 L70 -50 L62 -4 L46 34 L46 90 Z`;
    const thumbA = sp ? -52 : -20, ta = (thumbA * Math.PI) / 180;
    const tx = -50 + Math.sin(ta) * 104, ty = -46 - Math.cos(ta) * 104;
    s += finger(`M-46 -20 L${f1(-58 + Math.sin(ta) * 44)} ${f1(-46 - Math.cos(ta) * 40)} L${f1(tx)} ${f1(ty)}`, 42, k);
    if (hen) s += line(`M${f1(tx - Math.sin(ta) * 12)} ${f1(ty + Math.cos(ta) * 12)} L${f1(tx)} ${f1(ty)}`, tip, 42);
    s += `<path d="${palm}" fill="${k[1]}" transform="translate(5 5)"/>`;
    F.forEach((q) => {
      const a = ((q[3] * (sp ? 15 : 2.5)) * Math.PI) / 180, x = q[0] + Math.sin(a) * q[2], y = q[1] - Math.cos(a) * q[2];
      s += finger(`M${q[0]} ${q[1] + 20} L${f1(x)} ${f1(y)}`, 36, k);
      if (hen) s += line(`M${f1(x - Math.sin(a) * 16)} ${f1(y + Math.cos(a) * 16)} L${f1(x)} ${f1(y)}`, tip, 36);
      if (!o.palm) s += nail(f1(x), f1(y - 3), (a * 180) / Math.PI, k, o.nail);
    });
    s += `<path d="${palm}" fill="${k[0]}"/>`;
    if (o.palm) s += line("M-40 -92 Q0 -112 56 -84", k[1], 5) + line("M-52 -72 Q4 -74 48 -40", k[1], 5) + line("M-30 -84 Q-2 -40 -22 14", k[1], 5);
    if (hen) s += hennaBack;
    return s;
  }
  /* ---------- sleeves: from the wrist (y=52) back out of frame ---------- */
  function sleeve(o) {
    const c = o.c, d = o.d, w = o.w || 74, W = o.W || 150, L = 1500;
    const body = (y0, a, col, col2) => poly([[-a, y0], [a + 2, y0 + 4], [W, L], [-W, L]], col) + poly([[a * 0.36, y0 + 2], [a + 2, y0 + 4], [W, L], [W * 0.5, L]], col2);
    const wAt = (y) => w + ((W - w) * (y - 52)) / (L - 52);
    const band = (y, h, col) => poly([[-wAt(y), y], [wAt(y), y + 3], [wAt(y + h), y + h + 3], [-wAt(y + h), y + h]], col);
    let s = "";
    if (o.kind === "djellaba") {
      s = body(56, w, c, d);
      s += band(56, 16, o.trim) + band(82, 5, o.trim);
      s += line(`M0 96 L0 ${L}`, o.trim, 9);
      for (let i = 0; i < 24; i++) s += `<rect x="-15" y="${118 + i * 46}" width="30" height="13" rx="6" fill="${o.trim}"/>`;
    } else if (o.kind === "suit") {
      s = poly([[-56, 34], [56, 36], [66, 100], [-66, 100]], "#FBF7EC") + line("M-20 40 L-22 74", "#D8D2C2", 4) + body(74, w, c, d);
      s += [0, 1, 2].map((i) => `<circle cx="${w - 20}" cy="${104 + i * 28}" r="8" fill="${o.trim}"/>`).join("");
      if (o.watch) s += `<rect x="-52" y="6" width="104" height="24" fill="#3A2A20"/><circle cx="0" cy="17" r="30" fill="#E3B24A"/><circle cx="0" cy="17" r="22" fill="#FFF6E3"/>${line("M0 17 L0 3 M0 17 L10 22", "#1E1A18", 4)}`;
    } else if (o.kind === "knit") {
      s = body(52, w, c, d);
      for (let i = 0; i < 9; i++) s += band(150 + i * 120, 44, o.trim);
      s += poly([[-w + 8, 40], [w - 8, 42], [w + 2, 104], [-w - 2, 104]], d);
      for (let i = -4; i < 5; i++) s += line(`M${i * 14} 48 L${i * 15} 98`, c, 5);
    } else if (o.kind === "flower") {
      s = body(62, w, c, d) + band(62, 12, o.trim);
      const r = rng(o.seed || 3);
      for (let i = 0; i < 26; i++) {
        const y = 118 + i * 42, x = (r() - 0.5) * 1.5 * wAt(y), z = 12 + r() * 6;
        s += [0, 1, 2, 3, 4].map((q) => `<circle cx="${f1(x + Math.cos(q * 1.257) * z)}" cy="${f1(y + Math.sin(q * 1.257) * z)}" r="${f1(z * 0.72)}" fill="${o.trim}"/>`).join("") + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(z * 0.55)}" fill="#F0B63F"/>`;
      }
    } else { /* satin: plain with two hard folds */
      s = body(54, w, c, d) + band(54, 10, o.trim);
      s += poly([[-w * 0.5, 70], [-w * 0.2, 70], [-W * 0.1, L], [-W * 0.6, L]], d, 'opacity=".55"');
    }
    if (o.bangles) s += [[14, "#F0C04C"], [27, "#C98F22"], [40, "#F6D67C"], [52, "#D9A22E"]].map((q) => line(`M-46 ${q[0]} Q0 ${q[0] + 12} 48 ${q[0]}`, q[1], 9)).join("");
    return s;
  }

  /* ---------- food ---------- */
  const veg = {
    carrot: `${poly([[-17, -92], [2, -101], [21, -90], [27, -20], [22, 60], [8, 104], [-6, 100], [-22, 48], [-26, -24]], "#E8590C")}${poly([[-13, -84], [1, -91], [6, -20], [2, 88], [-6, 90], [-18, 44], [-21, -22]], "#F47A2E")}${line("M-18 -52 L4 -50 M-4 -8 L20 -6 M-18 34 L0 36 M2 66 L16 64", "#B9430A", 5)}`,
    courgette: `${poly([[-22, -98], [4, -106], [28, -92], [32, 0], [26, 88], [4, 104], [-24, 92], [-32, 2]], "#456F2A")}${poly([[-15, -86], [4, -93], [20, -82], [23, 0], [18, 78], [3, 91], [-17, 80], [-23, 2]], "#C9DB97")}${line("M0 -66 L1 70", "#A9C36F", 17)}${[-54, -34, -12, 10, 32, 54].map((y, i) => `<ellipse cx="${i % 2 ? 5 : -5}" cy="${y}" rx="3.4" ry="7" fill="#F4F2CE"/>`).join("")}`,
    pumpkin: `${poly([[-52, -74], [2, -92], [54, -70], [62, 0], [46, 66], [-2, 82], [-50, 62], [-60, -6]], "#B4551A")}${poly([[-46, -78], [0, -95], [46, -76], [52, -6], [38, 56], [-4, 70], [-44, 54], [-53, -8]], "#E2782B")}${poly([[-34, -62], [0, -76], [14, -40], [-6, 10], [-36, 14], [-43, -14]], "#F09A4C")}${line("M22 -58 L28 12 M-22 34 L14 44", "#C4611C", 5)}`,
    turnip: `${poly(blob(0, 0, 50, 60, 14, 0.05, 41), "#E9DFC6")}${poly([[-50, -14], [-38, -46], [0, -62], [38, -46], [50, -14], [22, -24], [-8, -12]], "#A5557E")}${line("M-22 24 Q0 36 24 22", "#CFC2A1", 5)}`,
    cabbage: `${poly([[0, 108], [-66, 40], [-78, -30], [-48, -84], [4, -100], [54, -82], [78, -26], [62, 44]], "#8FAE5B")}${poly([[0, 96], [-54, 34], [-62, -26], [-38, -70], [4, -84], [44, -68], [62, -22], [48, 38]], "#D6E3AE")}${line("M0 92 L-2 -66 M0 60 Q-34 26 -46 -22 M0 60 Q32 28 46 -18 M0 24 Q-18 -8 -26 -52 M0 24 Q18 -4 26 -48", "#A8C36F", 8)}`,
    meat: `${poly([[-88, -20], [-58, -66], [4, -74], [62, -48], [86, 2], [58, 52], [-6, 64], [-66, 42]], "#5E2B18")}${poly([[-80, -24], [-52, -64], [4, -70], [54, -48], [72, -6], [46, 36], [-10, 46], [-62, 28]], "#8A4527")}${poly([[-50, -40], [-10, -54], [28, -38], [10, -18], [-34, -14]], "#AD6239")}${poly([[62, -22], [122, -52], [138, -40], [136, -22], [146, -8], [128, 2], [76, 14]], "#F3E8CF")}${line("M-40 8 L6 18 M20 4 L48 10", "#5E2B18", 6)}`,
  };
  function chickpea(x, y, r) { return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(r)})"><circle cx="3" cy="4" r="16" fill="#9C6A22"/><circle r="15.5" fill="#E0A85A"/><circle cx="-3" cy="-4" r="9" fill="#EFC583"/><path d="M8 -13 L14 -4" stroke="#B57A32" stroke-width="4" stroke-linecap="round"/></g>`; }
  function dish(kind) {
    const r = rng(kind === "tfaya" ? 91 : 17);
    let s = "";
    let b = poly(blob(0, 0, 452, 450, 64, 0.008, 2), "#A8502F");
    b += poly(blob(-5, -7, 440, 437, 60, 0.008, 3), "#C1653E") + poly(blob(3, 4, 414, 412, 60, 0.008, 4), "#8A3D21");
    for (let i = 0; i < 40; i++) { /* painted strokes on the rim, a little uneven */
      const a = (i / 40) * Math.PI * 2 + r() * 0.03;
      b += `<rect x="-5" y="-14" width="${f1(8 + r() * 4)}" height="${f1(20 + r() * 7)}" transform="translate(${f1(Math.cos(a) * 427)} ${f1(Math.sin(a) * 425)}) rotate(${f1((a * 180) / Math.PI + (i % 2 ? 22 : -22))})" fill="#F1D9A8"/>`;
    }
    s += lift(b, "sh big");
    let m = poly(blob(0, 0, 384, 380, 46, 0.035, 21), "#D9AA4C") + poly(blob(-8, -10, 368, 364, 40, 0.04, 22), "#EBC46A") + poly(blob(-26, -32, 286, 280, 30, 0.07, 23), "#F2D181") + poly(blob(-40, -48, 186, 180, 22, 0.08, 24), "#F7DD9C");
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * 366, c = ["#D3A244", "#FBE9B8", "#DDB258", "#C8953A"][Math.floor(r() * 4)], z = 2.4 + r() * 3.2;
      m += `<rect x="${f1(Math.cos(a) * q)}" y="${f1(Math.sin(a) * q)}" width="${f1(z * 1.5)}" height="${f1(z)}" transform="rotate(${Math.floor(r() * 180)} ${f1(Math.cos(a) * q)} ${f1(Math.sin(a) * q)})" fill="${c}"/>`;
    }
    s += m;
    const put = (n, ang, rad, rot, k = 1) => { const a = (ang * Math.PI) / 180; s += lift(at(f1(Math.cos(a) * rad), f1(Math.sin(a) * rad), f1(ang + 90 + rot), veg[n], k), "sh low"); };
    if (kind === "tfaya") {
      /* sweet topping: caramelised onion ribbons, raisins, almonds, egg quarters round the edge */
      s += lift(poly(blob(0, 0, 232, 226, 24, 0.14, 61), "#7A3A14"), "sh low");
      const cols = ["#B4611F", "#8F4516", "#CF8231", "#A45319", "#DB9A48"];
      for (let i = 0; i < 74; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * 196, x = Math.cos(a) * q, y = Math.sin(a) * q, h = 22 + r() * 34, t = r() * 6.283;
        s += line(`M${f1(x - Math.cos(t) * h)} ${f1(y - Math.sin(t) * h)} Q${f1(x + Math.sin(t) * h * 0.9)} ${f1(y - Math.cos(t) * h * 0.9)} ${f1(x + Math.cos(t) * h)} ${f1(y + Math.sin(t) * h)}`, cols[i % 5], 9 + r() * 7);
      }
      for (let i = 0; i < 46; i++) { const a = r() * 6.283, q = 40 + Math.sqrt(r()) * 200, x = Math.cos(a) * q, y = Math.sin(a) * q, t = Math.floor(r() * 180); s += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${t})"><ellipse rx="15" ry="10" fill="#33130F"/><path d="M-9 -2 L7 -4" stroke="#6E3227" stroke-width="3.5" stroke-linecap="round"/></g>`; }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.25; s += lift(at(f1(Math.cos(a) * 292), f1(Math.sin(a) * 288), f1((a * 180) / Math.PI + 90), `<path d="M-40 20 Q-44 -34 0 -46 Q44 -34 40 20 Q0 36 -40 20 Z" fill="#FFF9EA"/><circle cx="0" cy="-3" r="19" fill="#F0A92E"/><circle cx="-4" cy="-7" r="9" fill="#F9C65C"/>`), "sh low"); }
      for (let i = 0; i < 26; i++) { const a = r() * 6.283, q = 60 + r() * 150; s += `<g transform="translate(${f1(Math.cos(a) * q)} ${f1(Math.sin(a) * q)}) rotate(${Math.floor(r() * 360)})"><path d="M0 -19 Q12 -4 7 13 Q0 20 -7 13 Q-12 -4 0 -19 Z" fill="#C98A48"/><path d="M-1 -15 Q-9 -2 -5 10" stroke="#F1C78C" stroke-width="4" fill="none"/></g>`; }
    } else {
      put("pumpkin", 22, 238, 6, 1.1); put("courgette", 52, 226, -7, 1.12); put("carrot", 80, 232, 4, 1.12); put("turnip", 106, 246, 14, 1.08);
      put("cabbage", 134, 216, -6, 1.12); put("carrot", 162, 236, -5, 1.1); put("pumpkin", 190, 238, 12, 1.12); put("courgette", 219, 224, 5, 1.12);
      put("carrot", 245, 232, -4, 1.14); put("turnip", 270, 246, -20, 1.05); put("cabbage", 297, 212, 5, 1.12); put("carrot", 326, 240, 7, 1.08); put("courgette", 352, 224, -6, 1.05);
      s += lift(at(-6, 6, -24, veg.meat, 1.28), "sh low");
      let ch = "";
      for (let i = 0; i < 52; i++) { const a = r() * 6.283, q = i < 24 ? 84 + r() * 54 : 150 + r() * 200; ch += chickpea(Math.cos(a) * q, Math.sin(a) * q, r() * 360); }
      s += ch;
    }
    return s;
  }
  const curl = (seed) => { /* steam as a cut paper ribbon, not smoke */
    const v = [["M0 0 C-46 -46 44 -84 4 -136 C-26 -176 14 -206 38 -196 C16 -186 10 -166 26 -140 C70 -74 -10 -52 26 0 Z"], ["M0 0 C38 -40 -40 -76 -6 -120 C18 -152 -8 -176 -28 -170 C-12 -160 -8 -146 -22 -124 C-62 -66 10 -44 -22 0 Z"]][seed % 2][0];
    return `<path d="${v}" fill="#FFF6E3"/>`;
  };

  /* ---------- things on the table ---------- */
  function glass(mint) {
    let s = poly(blob(0, 0, 66, 66, 30, 0.012, 33), "#E8B844") + `<circle r="60" fill="#9CC7BC"/><circle r="54" fill="#8A430F"/><circle cx="-2" cy="-3" r="50" fill="#B5651D"/><path d="M-44 -18 A48 48 0 0 1 6 -50 L4 -38 A36 36 0 0 0 -33 -14 Z" fill="#D98A35"/>`;
    s += [[-20, 26, 7], [-6, 34, 5], [-30, 14, 5], [22, 30, 6], [10, 38, 4], [34, 16, 5]].map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#F3D9A4"/>`).join("");
    const leaf = (x, y, r, k, c, v) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 26 L-15 10 L-17 -8 L-9 -26 L0 -38 L10 -26 L17 -8 L14 10 Z" fill="${c}"/><path d="M0 24 V-28 M0 6 L-9 -3 M0 6 L9 -3 M0 -10 L-7 -18 M0 -10 L7 -18" stroke="${v}" stroke-width="3" fill="none"/></g>`;
    if (mint) s += leaf(20, -8, 62, 0.92, "#3F7A35", "#2C5A26") + leaf(-8, -22, -34, 1, "#5E9C45", "#3F7A35") + leaf(6, 4, 14, 0.82, "#78B154", "#4C8538");
    return s;
  }
  const teapot = `
    <path d="M58 -20 L128 -58 L150 -50 L160 -28 L132 -18 L74 34 Z" fill="#B8801F"/><path d="M58 -20 L128 -58 L150 -50 L74 2 Z" fill="#E9B949"/>
    <path d="M-84 -26 C-172 -50 -178 54 -82 34 L-84 14 C-134 22 -134 -18 -84 -8 Z" fill="#B8801F"/>
    ${poly(blob(0, 0, 98, 98, 26, 0.012, 51), "#B8801F")}${poly(blob(-5, -6, 91, 91, 26, 0.012, 52), "#E3AE3E")}
    <path d="M-76 -30 A82 82 0 0 1 -6 -84 L-6 -70 A68 68 0 0 0 -62 -26 Z" fill="#FBE19A"/>
    ${Array.from({ length: 18 }, (_, i) => `<path d="M0 -84 L7 -66 L-7 -66 Z" transform="rotate(${i * 20})" fill="#B8801F"/>`).join("")}
    <circle r="56" fill="#B8801F"/><circle cx="-2" cy="-3" r="51" fill="#F0C45A"/><circle r="30" fill="#D49A2C"/><circle cx="4" cy="6" r="17" fill="#8E6116"/><circle r="16" fill="#FBE19A"/>`;
  function bread() {
    let s = poly(blob(0, 0, 138, 136, 32, 0.02, 71), "#A9672A") + poly(blob(-5, -6, 128, 126, 30, 0.03, 72), "#DDA052") + poly(blob(-14, -16, 98, 95, 24, 0.05, 73), "#EDBE77");
    s += [[-40, -30], [20, -56], [44, 10], [-16, 32], [-66, 22], [8, -8], [52, -40], [-34, 74], [26, 66]].map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="#A9672A"/>`).join("");
    s += [[-60, -52], [34, 40], [-6, -80], [70, 24], [-80, -8], [0, 84]].map((q, i) => `<path d="M${q[0]} ${q[1]} l${9 + i} 5 l-3 6 l-${8 + i} -4 Z" fill="#C98A3E"/>`).join("");
    return s;
  }
  const breadPiece = poly([[-60, 26], [-46, -30], [-2, -56], [44, -40], [66, 14], [22, 34], [-8, 22], [-34, 40]], "#A9672A") + poly([[-54, 16], [-42, -32], [-3, -54], [40, -40], [56, 4], [20, 22], [-10, 12], [-34, 28]], "#E4AE62") + poly([[-34, 28], [-10, 12], [20, 22], [56, 4], [66, 14], [22, 34], [-8, 22]], "#FBE9C6");
  const jug = `
    <path d="M70 -34 L138 -66 L150 -40 L142 -14 L80 34 Z" fill="#EFE6D0"/>
    ${poly(blob(0, 0, 96, 96, 28, 0.012, 81), "#2D6E9E")}${poly(blob(-4, -5, 90, 90, 28, 0.012, 82), "#F8F1DF")}<circle r="72" fill="#CFC5AC"/><circle cx="2" cy="3" r="67" fill="#FFFDF6"/>
    <path d="M-50 -14 A52 52 0 0 1 10 -50 L6 -36 A38 38 0 0 0 -36 -12 Z" fill="#EDE5D0"/>
    ${[[18, 22, 8], [30, 6, 5], [8, 36, 5]].map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#E4DAC1"/>`).join("")}
    ${Array.from({ length: 20 }, (_, i) => `<rect x="-5" y="-87" width="10" height="9" transform="rotate(${i * 18})" fill="#2D6E9E"/>`).join("")}
    <path d="M-84 -20 L-150 -14 L-152 14 L-84 22 L-84 8 L-134 6 L-134 -4 L-84 -8 Z" fill="#2D6E9E"/>`;
  function olives() {
    const r = rng(5); let s = poly(blob(0, 0, 74, 74, 24, 0.015, 91), "#2D6E9E") + `<circle cx="-2" cy="-3" r="66" fill="#F8F1DF"/><circle r="54" fill="#B9AE92"/>`;
    for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 12 + Math.sqrt(i) * 9; s += `<g transform="translate(${f1(Math.cos(a) * q)} ${f1(Math.sin(a) * q)}) rotate(${Math.floor(r() * 180)})"><ellipse rx="16" ry="12" fill="${["#5B2A44", "#6B7A2A", "#8A9A3A"][i % 3]}"/><ellipse cx="-4" cy="-4" rx="5" ry="3" fill="#D9D0B8"/></g>`; }
    return s;
  }
  function tray(R) { /* chased brass tray */
    let s = poly(blob(0, 0, R, R, 72, 0.006, 101), "#A8741B") + poly(blob(-6, -8, R - 9, R - 9, 72, 0.006, 102), "#E2AE40") + `<circle r="${R - 44}" fill="#B9831F"/><circle cx="4" cy="6" r="${R - 50}" fill="#EDBE55"/>`;
    const n = 48;
    for (let i = 0; i < n; i++) s += `<path d="M0 ${-(R - 13)} L9 ${-(R - 35)} L-9 ${-(R - 35)} Z" transform="rotate(${(i * 360) / n})" fill="#A8741B"/>`;
    for (let i = 0; i < 60; i++) s += `<rect x="-3" y="${-(R - 66)}" width="6" height="${i % 2 ? 14 : 22}" transform="rotate(${i * 6})" fill="#C8902B"/>`;
    s += `<circle r="${R - 96}" fill="none" stroke="#C8902B" stroke-width="5"/>`;
    s += `<path d="M${-(R - 22)} ${-R * 0.18} A${R - 22} ${R - 22} 0 0 1 ${-R * 0.34} ${-(R * 0.89)} L${-R * 0.32} ${-(R * 0.86)} A${R - 40} ${R - 40} 0 0 0 ${-(R - 36)} ${-R * 0.17} Z" fill="#FBE3A2"/>`;
    return s;
  }
  function table() { /* centre 540,980 radius 860 */
    const c = 'cx="540" cy="980" fill="none"'; let s = "";
    s += `<g class="sh big"><circle ${c} r="884" stroke="#F1DFB6" stroke-width="54" stroke-dasharray="8 7"/><circle ${c} r="878" stroke="#D9B36A" stroke-width="40" stroke-dasharray="5 25"/>${poly(blob(540, 980, 862, 862, 140, 0.003, 111), "#0F5257")}</g>`;
    s += `<circle ${c} r="846" stroke="#0A3E43" stroke-width="10"/>
      <circle ${c} r="812" stroke="#F1DFB6" stroke-width="7"/><circle ${c} r="790" stroke="#F1DFB6" stroke-width="22" stroke-dasharray="26 16"/><circle ${c} r="790" stroke="#C4562B" stroke-width="10" stroke-dasharray="14 28" stroke-dashoffset="-6"/>
      <circle ${c} r="768" stroke="#F1DFB6" stroke-width="7"/><circle ${c} r="748" stroke="#E2A93B" stroke-width="9" stroke-dasharray="10 11"/>`;
    /* ironing folds, a tea ring and crumbs */
    s += poly([[0, 1452], [1080, 1418], [1080, 1424], [0, 1459]], "#17666B") + poly([[0, 1459], [1080, 1424], [1080, 1429], [0, 1465]], "#0B4348");
    s += poly([[236, 160], [242, 160], [262, 1790], [256, 1790]], "#17666B") + poly([[242, 160], [247, 160], [267, 1790], [262, 1790]], "#0B4348");
    s += `<path d="M560 1560 A52 52 0 1 1 512 1522" fill="none" stroke="#0A3E43" stroke-width="7"/>`;
    const r = rng(77);
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, q = 470 + r() * 150; s += `<rect x="${f1(540 + Math.cos(a) * q)}" y="${f1(980 + Math.sin(a) * q)}" width="${f1(5 + r() * 4)}" height="${f1(4 + r() * 2)}" transform="rotate(${Math.floor(r() * 50)} ${f1(540 + Math.cos(a) * q)} ${f1(980 + Math.sin(a) * q)})" fill="${i % 3 ? "#EBC46A" : "#F7DD9C"}"/>`; }
    return s;
  }
  function floor() { /* striped wool rug */
    let s = `<rect x="-400" y="-400" width="1880" height="3000" fill="#C4714C"/>`;
    [[-60, 70, "#A9573A"], [40, 16, "#F1DFB6"], [86, 60, "#8E3F2E"], [168, 12, "#E2A93B"], [230, 90, "#A9573A"], [1700, 40, "#8E3F2E"], [1764, 14, "#F1DFB6"], [1806, 90, "#A9573A"]].forEach((q) => { s += `<rect x="-400" y="${q[0]}" width="1880" height="${q[1]}" fill="${q[2]}"/>`; });
    return s;
  }
  /* ---------- paper: bubbles, strips ---------- */
  function bubble(w, h, tail, seed, fill = "#FFF6E3") {
    /* chunky hand-cut slab: straight scissor cuts, clipped corners, one wedge tail pointing at the speaker */
    const r = rng(seed), j = () => (r() - 0.5) * Math.min(w, h) * 0.05, c = Math.min(w, h) * 0.24;
    const p = [[c, j()], [w * 0.5, j()], [w - c, j()], [w - c * 0.3, c * 0.34], [w + j(), c], [w + j(), h - c], [w - c * 0.34, h - c * 0.3], [w - c, h + j()], [w * 0.46, h + j()], [c, h + j()], [c * 0.3, h - c * 0.34], [j(), h - c], [j(), c], [c * 0.36, c * 0.28]];
    const [bx, by, tx, ty, tw] = tail, dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy), nx = (-dy / l) * tw, ny = (dx / l) * tw;
    return poly([[bx + nx, by + ny], [tx, ty], [bx - nx, by - ny]], fill) + poly(p, fill);
  }
  function strip(w, h, seed, fill = "#F0B63F") { /* torn at both ends */
    const r = rng(seed), p = [[0, 4]]; p.push([w * 0.4, 0], [w, 5]);
    for (let i = 1; i < 6; i++) p.push([w + (i % 2 ? -14 : 8) * (0.6 + r()), (h * i) / 6]);
    p.push([w - 4, h - 2], [w * 0.55, h + 2], [2, h]);
    for (let i = 5; i > 0; i--) p.push([(i % 2 ? 14 : -8) * (0.6 + r()), (h * i) / 6]);
    return poly(p, fill);
  }
  /* ---------- her lap ---------- */
  function lap() {
    let s = `<rect x="-60" y="1500" width="1200" height="2300" fill="#6A44AE"/>`;
    s += poly([[-60, 1500], [150, 1500], [70, 2500], [130, 3700], [-60, 3700]], "#57369A") + poly([[1140, 1500], [900, 1500], [1010, 2450], [940, 3700], [1140, 3700]], "#57369A");
    s += poly([[210, 1500], [262, 1500], [196, 2700], [150, 2900]], "#7D57C2") + poly([[800, 1500], [842, 1500], [930, 2700], [890, 2900]], "#7D57C2");
    s += poly([[330, 1500], [350, 1500], [300, 2600]], "#57369A") + poly([[720, 1500], [742, 1500], [800, 2700]], "#57369A");
    s += line("M540 1500 L540 3700", "#E9C75F", 14) + Array.from({ length: 44 }, (_, i) => `<rect x="516" y="${1520 + i * 50}" width="48" height="17" rx="8" fill="#E9C75F"/>`).join("");
    return s;
  }
  function bigThumb(side) { /* holding a phone: thumb over the glass, base 0,0, pointing up and inwards; side 1 = right hand */
    const k = SKIN.b, m = side < 0 ? 'transform="scale(-1 1)"' : "";
    return `<g ${m}>${line("M60 60 L10 -190 L-96 -372", k[1], 128, 'transform="translate(9 11)"')}${line("M60 60 L10 -190 L-96 -372", k[0], 128)}
      ${line("M-34 -206 q26 -20 50 -14 M-24 -186 q22 -16 40 -12", k[1], 6)}
      <path d="M-128 -430 Q-104 -446 -82 -424 L-62 -384 Q-64 -350 -92 -346 Q-118 -352 -134 -392 Z" fill="${k[2]}"/><path d="M-116 -424 Q-102 -434 -90 -418 L-82 -402 L-108 -392 Z" fill="#FFF1E2"/></g>`;
  }
  function bigPalm(side) { /* the heel of the hand beside the phone and the sleeve coming in from the corner */
    const k = SKIN.b, m = side < 0 ? 'transform="scale(-1 1)"' : "";
    return `<g ${m}>${poly([[-40, -330], [30, -372], [150, -330], [260, -60], [230, 330], [40, 330], [-70, 120], [-80, -120]], k[0])}${poly([[-40, -330], [-12, -347], [-34, -110], [-10, 120], [70, 330], [40, 330], [-70, 120], [-80, -120]], k[1])}
      ${poly([[-56, 190], [90, 150], [330, 90], [420, 900], [-160, 900]], "#8A63CF")}${poly([[-56, 190], [20, 169], [-40, 900], [-160, 900]], "#6F49B6")}${poly([[-62, 190], [330, 86], [334, 128], [-66, 236]], "#E9C75F")}${line("M-66 262 L336 156", "#E9C75F", 8)}</g>`;
  }
  const handset = `<path d="M-30 -8 Q0 -30 30 -8 L30 10 L14 10 L11 -2 Q0 -7 -11 -2 L-14 10 L-30 10 Z" fill="#FFF6E3"/>`;
  function callPhone() { /* 270 x 490, incoming call */
    return `<rect x="0" y="0" width="270" height="490" rx="34" fill="#4B4540"/><rect x="0" y="0" width="264" height="484" rx="34" fill="#8D857B"/><rect x="5" y="5" width="258" height="478" rx="30" fill="#1E1A18"/><rect x="13" y="13" width="242" height="462" rx="23" fill="#17353A"/>
      ${poly([[13, 330], [255, 292], [255, 452], [232, 475], [36, 475], [13, 452]], "#0F272B")}
      <circle cx="78" cy="404" r="38" fill="#D8382F"/><circle cx="190" cy="404" r="38" fill="#4F9A3C"/>${at(78, 412, 0, handset, 0.86)}${at(190, 402, -128, handset, 0.86)}`;
  }
  window.ART = { hand, flatHand, sleeve, dish, curl, glass, teapot, bread, breadPiece, jug, olives, tray, table, floor, bubble, strip, lap, bigThumb, bigPalm, callPhone, poly, blob, line, lift, at, SKIN };
})();
