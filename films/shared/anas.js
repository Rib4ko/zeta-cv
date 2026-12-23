// The man in the photo booth. Flat colour, no outlines. pose: what went wrong this time.
const anas = ({ eyes = "open", mouth = "smile", dx = 0, tilt = 0, extra = "", hair = 0 } = {}) => {
  const eye = (x) => eyes === "open" ? `<ellipse cx="${x}" cy="196" rx="9" ry="12" fill="#23170f"/><circle cx="${x + 3}" cy="191" r="3" fill="#fff"/>`
    : eyes === "half" ? `<path d="M${x - 15} 196a15 13 0 0 0 30 0z" fill="#fff"/><path d="M${x - 5} 196a9 10 0 0 0 16 0z" fill="#23170f"/><path d="M${x - 18} 196h36" stroke="#8d5a3b" stroke-width="6" stroke-linecap="round"/>`
    : `<path d="M${x - 15} 196q15 11 30 0" fill="none" stroke="#23170f" stroke-width="6" stroke-linecap="round"/>`;
  const lips = { smile: '<path d="M176 254q24 18 48 0" fill="none" stroke="#7c3326" stroke-width="7" stroke-linecap="round"/>', flat: '<path d="M180 258h40" stroke="#7c3326" stroke-width="7" stroke-linecap="round"/>', big: '<path d="M168 248h64q-6 34-32 34t-32-34z" fill="#fff" stroke="#7c3326" stroke-width="5"/>', oh: '<ellipse cx="200" cy="262" rx="13" ry="17" fill="#7c3326"/>' }[mouth];
  return `<g transform="translate(${dx} 0) rotate(${tilt} 200 400)">
  <path d="M40 400q6-86 98-98h124q92 12 98 98z" fill="#9cc3d6"/><path d="M160 302l40 48 40-48-14-18h-52z" fill="#fff"/><path d="M200 350v50" stroke="#7ba6bb" stroke-width="4"/>
  <path d="M168 236h64v62q-32 34-64 0z" fill="#b87a52"/>
  <ellipse cx="116" cy="202" rx="16" ry="24" fill="#c98a60"/><ellipse cx="284" cy="202" rx="16" ry="24" fill="#c98a60"/>
  <path d="M118 176q0-90 82-90t82 90q2 118-82 122-84-4-82-122z" fill="#d79a6e"/>
  <path d="M112 186q-14-120 88-122 104 2 88 122-6-46-28-62-60 20-118-2-24 16-30 64z" fill="#23170f"/>${hair ? '<path d="M170 70q-14-40 10-52 0 24 18 30 0-30 26-36-10 26 8 40z" fill="#23170f"/>' : ""}
  <path d="M142 168q18-12 36-3M222 165q18-9 36 3" fill="none" stroke="#23170f" stroke-width="9" stroke-linecap="round"/>${eye(162)}${eye(238)}
  <path d="M200 200q-12 28 4 32" fill="none" stroke="#a9693f" stroke-width="6" stroke-linecap="round"/>
  <path d="M160 246q18-16 40-8 22-8 40 8-18 4-40 0-22 4-40 0z" fill="#23170f"/>${lips}${extra}</g>`;
};
const rideau = (c = "#b3355a", d = "#8f2546") => `<rect x="-20" y="-20" width="440" height="560" fill="${c}"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${-10 + i * 56} -20h22q8 280-4 560h-18z" fill="${d}"/>`).join("");
