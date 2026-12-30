/** Karim, the public writer who types and stamps the CV. Every pixel is drawn here, so there is nothing to download. */

import { bandOf, HEIGHT, WIDTH, type Moment } from "@/lib/karim";

type Picture = (string | null)[];
type Point = [number, number];

const INK = "#1d1420";
const SKIN = { base: "#f0bd91", shade: "#d9976a", dark: "#b06f49", light: "#fbd6b2" };
const HAIR = "#2a1c1a";
const SUIT = { base: "#2b3f78", shade: "#1e2c58", light: "#3f5aa3" };
const TIE = { base: "#d02f3a", shade: "#97202c" };
const STAMP_RED = "#d1202f";
/** The ink of the score. */
const INKS = { low: STAMP_RED, middle: "#d96a00", high: "#15803d" };
const WOOD = { base: "#a8623a", shade: "#7d4427", light: "#c98350" };

const TABLE = 76;
/** The middle of Karim and of the paper. */
const MAN = 38;
const PAPER = { x: 72, width: 32, middle: 88, height: 38 };

const empty = (): Picture => new Array<string | null>(WIDTH * HEIGHT).fill(null);
const get = (b: Picture, x: number, y: number) => (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT ? null : b[y * WIDTH + x]);
/** One part at a time is drawn on its own sheet, and only the corner of it that was used is looked at. */
const sheet = empty();
const used = { left: WIDTH, right: -1, top: HEIGHT, bottom: -1 };

function dot(b: Picture, x: number, y: number, c: string) {
  const [i, j] = [Math.round(x), Math.round(y)];
  if (i < 0 || j < 0 || i >= WIDTH || j >= HEIGHT) return;
  b[j * WIDTH + i] = c;
  if (b !== sheet) return;
  if (i < used.left) used.left = i;
  if (i > used.right) used.right = i;
  if (j < used.top) used.top = j;
  if (j > used.bottom) used.bottom = j;
}
function box(b: Picture, x: number, y: number, w: number, h: number, c: string) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(b, x + i, y + j, c);
}
const row = (b: Picture, y: number, from: number, to: number, c: string) => box(b, from, y, to - from + 1, 1, c);

/** A thick line with soft corners, for arms and cords. */
function limb(b: Picture, [x0, y0]: Point, [x1, y1]: Point, size: number, c: string) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps) - (size >> 1);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps) - (size >> 1);
    for (let j = 0; j < size; j++) {
      for (let k = 0; k < size; k++) {
        const corner = (j === 0 || j === size - 1) && (k === 0 || k === size - 1);
        if (size < 4 || !corner) dot(b, x + k, y + j, c);
      }
    }
  }
}

/** Draws a part with a dark line around it, so it stays readable on top of the others. */
function part(to: Picture, draw: (b: Picture) => void) {
  const b = sheet;
  draw(b);
  const { left, right, top, bottom } = used;
  for (let y = Math.max(0, top - 1); y <= Math.min(HEIGHT - 1, bottom + 1); y++) {
    for (let x = Math.max(0, left - 1); x <= Math.min(WIDTH - 1, right + 1); x++) {
      const c = get(b, x, y);
      if (c) to[y * WIDTH + x] = c;
      else if (get(b, x - 1, y) || get(b, x + 1, y) || get(b, x, y - 1) || get(b, x, y + 1)) to[y * WIDTH + x] = INK;
    }
  }
  for (let y = top; y <= bottom; y++) b.fill(null, y * WIDTH + left, y * WIDTH + right + 1);
  Object.assign(used, { left: WIDTH, right: -1, top: HEIGHT, bottom: -1 });
}

// ---- the street -------------------------------------------------------------------------------

/** What never moves: the medina at sunset, a house with a blue door, a band of zellige and the pole of the parasol. */
function street(): Picture {
  const b = empty();
  // The sky. Every other pixel mixes two colours where they meet.
  const sky = ["#f6b98a", "#f9c795", "#fbd5a5", "#fde2b9", "#feecd0"];
  for (let y = 0; y < 60; y++) {
    const band = Math.min(4, Math.floor(y / 11));
    for (let x = 0; x < WIDTH; x++) dot(b, x, y, sky[y % 11 > 8 && (x + y) % 2 ? Math.min(4, band + 1) : band]);
  }
  // Houses far away, then closer ones, with flat roofs and small windows.
  for (const [x, y, w] of [[0, 46, 9], [20, 43, 13], [33, 47, 12], [45, 42, 11], [56, 46, 14], [70, 41, 13], [83, 45, 20]]) {
    box(b, x, y, w, 60 - y, "#f3c096");
    row(b, y, x, x + w - 1, "#f9d3ae");
    box(b, x + w - 2, y, 2, 60 - y, "#e8ae82");
  }
  for (const [x, y, w] of [[0, 52, 7], [18, 50, 12], [30, 53, 17], [47, 49, 12], [59, 53, 12], [71, 50, 16], [87, 52, 16]]) {
    box(b, x, y, w, 60 - y, "#e09a6b");
    row(b, y, x, x + w - 1, "#efb286");
    box(b, x + w - 2, y + 1, 2, 60 - y, "#cc8357");
    for (let k = x + 2; k < x + w - 4; k += 5) box(b, k, y + 3, 2, 3, "#8c4f35");
  }
  // The minaret, with its lantern, three golden balls and a band of green tiles.
  box(b, 7, 26, 12, 34, "#c9774a");
  box(b, 7, 26, 2, 34, "#dd9061");
  box(b, 16, 26, 3, 34, "#a95e39");
  for (let x = 7; x < 19; x += 3) box(b, x, 24, 2, 2, "#c9774a");
  row(b, 28, 7, 18, "#1f7f6d");
  row(b, 29, 7, 18, "#35a08a");
  box(b, 11, 18, 5, 6, "#c9774a");
  box(b, 14, 18, 2, 6, "#a95e39");
  row(b, 17, 11, 15, "#1f7f6d");
  row(b, 16, 12, 14, "#35a08a");
  for (const y of [15, 13]) dot(b, 13, y, "#f2c14b");
  row(b, 14, 12, 14, "#f2c14b");
  for (const y of [33, 43]) {
    row(b, y, 12, 13, "#6d3a26");
    box(b, 11, y + 1, 4, 5, "#6d3a26");
    row(b, y + 7, 9, 16, "#e6a677");
  }
  // A palm tree between the houses.
  for (let y = 27; y < 60; y++) row(b, y, 68, 70, y % 3 ? "#8a5433" : "#6d3a26");
  for (const [x, y] of [[-5, 3], [-5, -2], [-3, -5], [3, -5], [7, -2], [8, 3]]) {
    limb(b, [69, 25], [69 + x * 0.6, 25 + y - 1], 2, "#3f8f4f");
    limb(b, [69 + x * 0.6, 24 + y], [69 + x, 27 + y], 2, "#2a6e45");
  }
  // The house in front, on the right.
  box(b, 101, 0, 35, HEIGHT, "#e08f63");
  box(b, 101, 0, 2, 60, "#f0ab80");
  for (const [x, y, w] of [[104, 15, 7], [106, 16, 6], [128, 14, 5]]) row(b, y, x, x + w, "#c87749");
  // The door, under a horseshoe arch.
  const arch = [5, 8, 10, 11, 12, 13, 13, 14, 14, 14, 14, 13, 13, 12];
  const door = 119;
  arch.forEach((half, i) => row(b, 19 + i, door - half - 2, door + half + 2, "#fff0d8"));
  box(b, door - 14, 33, 29, 43, "#fff0d8");
  arch.forEach((half, i) => row(b, 21 + i, door - half, door + half, "#2458b8"));
  box(b, door - 12, 34, 25, 42, "#2458b8");
  box(b, door, 22, 1, 54, "#173c85");
  for (let y = 38; y < 74; y += 7) for (const x of [-9, -5, 4, 8]) dot(b, door + x, y, "#f2c14b");
  // Zellige along the wall.
  box(b, 0, 60, 105, 9, "#fff0d8");
  for (let x = 4; x < 104; x += 8) {
    [0, 1, 2, 3, 2, 1, 0].forEach((half, j) => row(b, 61 + j, x - half, x + half, x % 16 === 4 ? "#1f7f6d" : "#2458b8"));
    dot(b, x, 64, "#f2c14b");
    dot(b, x + 4, 61, "#c23b2e");
    dot(b, x + 4, 67, "#c23b2e");
  }
  box(b, 0, 69, WIDTH, 23, "#b9714d");
  row(b, 69, 0, WIDTH, "#8c4f35");
  box(b, 61, 8, 3, 68, "#7d4427");
  box(b, 61, 8, 1, 68, "#c98350");
  return b;
}
let wall: Picture | null = null;

/** Two birds cross the sky, over and over. */
function birds(to: Picture, t: number) {
  for (const [late, y] of [[0, 19], [9, 23]]) {
    const x = Math.round(((t * 7 + late) % 190) - 20);
    const wing = Math.floor(t * 5 + late) % 2 ? -1 : 1;
    for (const [i, up] of [[-2, wing], [-1, 0], [0, 0], [1, 0], [2, wing]]) if (x + i < 101) dot(to, x + i, y - up, "#6d3a26");
  }
}

function parasol(to: Picture, up: number) {
  part(to, (b) => {
    for (let j = 0; j < 11; j++) {
      const half = Math.round(18 + 36 * Math.sqrt(j / 10));
      for (let x = -half; x <= half; x++) dot(b, 62 + x, j - up, Math.floor((x / half) * 4.5 + 20.5) % 2 ? "#0b62c4" : "#fff6e6");
    }
    for (let x = -54; x <= 54; x++) if ((x + 54) % 12 < 9) dot(b, 62 + x, 11 - up, Math.floor((x / 54) * 4.5 + 20.5) % 2 ? "#084a96" : "#e4d5bb");
  });
}

function table(to: Picture) {
  part(to, (b) => {
    box(b, 12, TABLE + 5, 114, 14, WOOD.shade);
    for (let x = 19; x < 124; x += 11) {
      [0, 1, 2, 3, 2, 1, 0].forEach((half, j) => row(b, TABLE + 7 + j, x - half, x + half, WOOD.base));
      dot(b, x, TABLE + 10, "#f2c14b");
    }
  });
  part(to, (b) => {
    box(b, 7, TABLE, 124, 4, WOOD.base);
    row(b, TABLE, 7, 130, WOOD.light);
  });
}

function glass(to: Picture, x: number, y: number, t: number) {
  part(to, (b) => {
    box(b, x, y, 6, 8, "#f6e7c4");
    box(b, x, y + 2, 6, 5, "#d98a1f");
    box(b, x + 1, y + 2, 1, 5, "#f3bd57");
    row(b, y + 1, x, x + 5, "#f2c14b");
    row(b, y, x + 2, x + 4, "#3d9a4f");
  });
  for (let i = 0; i < 3; i++) dot(to, x + 2 + Math.round(Math.sin(t * 3 + i * 1.7)), y - 3 - i * 2, "#ffffff");
}

function inkPad(to: Picture) {
  part(to, (b) => {
    box(b, 109, TABLE - 3, 15, 3, "#2c2733");
    row(b, TABLE - 3, 110, 122, STAMP_RED);
  });
}

// ---- the paper and the typewriter ---------------------------------------------------------------

/** Which bars of a digit are drawn: top, top left, top right, middle, bottom left, bottom right, bottom. */
const BARS = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];

function digits(b: Picture, score: number, middle: number, y: number, ink: string) {
  const text = String(score);
  const widths = [...text].map((d) => (d === "1" ? 2 : 6));
  let x = middle - Math.floor((widths.reduce((sum, w) => sum + w, 0) + (text.length - 1) * 2) / 2) + 1;
  [...text].forEach((d, i) => {
    if (d === "1") box(b, x, y, 2, 11, ink);
    else {
      const on = [...BARS[Number(d)]].map(Number);
      if (on[0]) box(b, x, y, 6, 2, ink);
      if (on[1]) box(b, x, y, 2, 6, ink);
      if (on[2]) box(b, x + 4, y, 2, 6, ink);
      if (on[3]) box(b, x, y + 5, 6, 2, ink);
      if (on[4]) box(b, x, y + 5, 2, 6, ink);
      if (on[5]) box(b, x + 4, y + 5, 2, 6, ink);
      if (on[6]) box(b, x, y + 9, 6, 2, ink);
    }
    x += widths[i] + 2;
  });
}

function paper(to: Picture, { lines, score, typing, beat }: { lines: number; score: number | null; typing: boolean; beat: number }) {
  const height = Math.round(8 + ((PAPER.height - 8) * Math.min(lines, 9)) / 9);
  const top = TABLE - 15 - height;
  part(to, (b) => {
    box(b, PAPER.x, top, PAPER.width, height, "#ffffff");
    box(b, PAPER.x, top, 1, height, "#d9dce6");
    const text = (dy: number, from: number, to: number, c: string, h = 1) => {
      if (dy + h < height) box(b, PAPER.x + from, top + dy, to - from, h, c);
    };
    text(3, 4, 18, INK, 2);
    text(7, 4, 14, "#0066cc");
    for (let i = 0; i < 10; i++) {
      const last = typing && 11 + i * 3 + 4 >= height;
      text(11 + i * 3, 4, last ? 8 + (beat % 5) * 4 : [28, 24, 27, 19][i % 4], last ? "#5b6072" : "#ced2dc");
    }
    if (score === null) return;
    const ink = INKS[bandOf(score)];
    // The stamp: a ring with the score in it. It has a few gaps, like real ink.
    const [cx, cy] = [PAPER.middle, top + 24];
    for (let y = -13; y <= 13; y++) {
      for (let x = -14; x <= 14; x++) {
        const r = Math.hypot(x * 0.94, y);
        if (r < 10.6) dot(b, cx + x, cy + y, "#ffffff");
        if (r >= 10.6 && r < 12.8 && (x * 7 + y * 13) % 17 !== 0) dot(b, cx + x, cy + y, ink);
      }
    }
    digits(b, score, cx, cy - 5, ink);
  });
}

function typewriter(to: Picture, beat: number, typing: boolean) {
  const x = 65;
  const shift = typing ? beat % 2 : 0;
  part(to, (b) => {
    box(b, x + 4 + shift, TABLE - 16, 38, 4, "#2c2733");
    row(b, TABLE - 16, x + 5 + shift, x + 40 + shift, "#5d5669");
    box(b, x + 2 + shift, TABLE - 15, 2, 2, "#f2c14b");
    box(b, x + 42 + shift, TABLE - 15, 2, 2, "#f2c14b");
  });
  part(to, (b) => {
    for (let j = 0; j < 12; j++) row(b, TABLE - 12 + j, x + Math.max(0, 6 - j) - Math.max(0, j - 6), x + 42, "#c5432f");
    row(b, TABLE - 12, x + 7, x + 41, "#e46b50");
    box(b, x + 40, TABLE - 11, 3, 11, "#8d2a20");
    row(b, TABLE - 1, x - 5, x + 42, "#8d2a20");
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 8; i++) {
        const down = typing && (i * 3 + j) % 8 === beat % 8 ? 1 : 0;
        box(b, x + 4 - j * 2 + i * 3, TABLE - 9 + j * 3 + down, 2, 2 - down, j === 1 && i === 3 ? "#f2c14b" : "#fff3d6");
      }
    }
    box(b, x + 32, TABLE - 9, 6, 3, "#fff3d6");
  });
}

/** The stamp stands on its rubber. (x, y) is the middle of its foot. */
function stamp(to: Picture, x: number, y: number) {
  part(to, (b) => {
    box(b, x - 6, y - 3, 13, 2, WOOD.base);
    row(b, y - 3, x - 6, x + 6, WOOD.light);
    row(b, y - 1, x - 6, x + 6, STAMP_RED);
    box(b, x - 1, y - 8, 3, 5, WOOD.shade);
    box(b, x - 2, y - 11, 5, 4, WOOD.base);
    dot(b, x - 1, y - 10, WOOD.light);
  });
}

// ---- Karim --------------------------------------------------------------------------------------

function tarbouche(to: Picture, x: number, y: number, sway: number) {
  part(to, (b) => {
    for (let j = 0; j < 12; j++) {
      const i = Math.floor((11 - j) / 4);
      row(b, y - 11 + j, x + 1 + i, x + 18 - i, "#c4262e");
      row(b, y - 11 + j, x + 1 + i, x + 4 + i, "#8f1822");
      row(b, y - 11 + j, x + 14 - i, x + 15 - i, "#e2504f");
    }
    row(b, y - 12, x + 5, x + 14, "#e2504f");
    row(b, y - 11, x + 3, x + 16, "#c4262e");
    row(b, y, x + 1, x + 18, "#8f1822");
    row(b, y - 13, x + 9, x + 10, INK);
    limb(b, [x + 9, y - 12], [x + 5, y - 10], 1, INK);
    limb(b, [x + 5, y - 10], [x + 4 + sway, y - 6], 1, INK);
    row(b, y - 6, x + 3 + sway, x + 5 + sway, "#e8b13c");
    box(b, x + 3 + sway, y - 5, 3, 6, INK);
    dot(b, x + 4 + sway, y - 4, "#7a6680");
    dot(b, x + 4 + sway, y - 2, "#7a6680");
  });
}

interface Face {
  look: "down" | "paper";
  blink: boolean;
  happy: boolean;
}
const FACE: Point[] = [[2, 18], [1, 19], [1, 19], [1, 19], [1, 19], [1, 19], [1, 19], [1, 20], [1, 21], [1, 21], [2, 20], [2, 19], [3, 19], [4, 18], [5, 17], [7, 15]];

function head(to: Picture, x: number, y: number, { look, blink, happy }: Face, hat: { up: number; sway: number }) {
  part(to, (b) => {
    if (hat.up > 0) [[5, 14], [3, 16], [2, 18], [1, 19]].forEach(([from, to2], j) => row(b, y - 4 + j, x + from, x + to2, HAIR));
    FACE.forEach(([from, to2], j) => {
      row(b, y + j, x + from, x + to2, SKIN.base);
      row(b, y + j, x + from, x + from + (j > 11 ? 4 : 2), SKIN.shade);
    });
    row(b, y + 15, x + 7, x + 15, SKIN.shade);
    row(b, y + 14, x + 6, x + 9, SKIN.shade);
    for (let j = 0; j < 7; j++) row(b, y + j, x + (j < 5 ? 0 : 1), x + (j < 4 ? 6 : 4), HAIR);
    box(b, x + 3, y + 5, 4, 5, SKIN.base);
    dot(b, x + 3, y + 5, HAIR);
    dot(b, x + 6, y + 9, SKIN.shade);
    box(b, x + 4, y + 6, 2, 3, SKIN.shade);
    dot(b, x + 5, y + 7, SKIN.dark);
    if (hat.up > 0) box(b, x + 7, y, 12, 1, HAIR);
    else {
      row(b, y + 1, x + 7, x + 19, SKIN.shade);
      row(b, y, x + 7, x + 18, SKIN.dark);
    }
    for (const [i, j, c] of [[20, 9, SKIN.shade], [19, 10, SKIN.shade], [20, 7, SKIN.light], [20, 8, SKIN.light]] as const) dot(b, x + i, y + j, c);
    box(b, x + 9, y + 9, 2, 1, "#ee9a80");
    if (happy) {
      box(b, x + 12, y + 11, 6, 1, "#ffffff");
      row(b, y + 12, x + 12, x + 17, "#8e3b35");
      row(b, y + 13, x + 13, x + 16, "#8e3b35");
    } else {
      row(b, y + 12, x + 13, x + 16, "#8e3b35");
      dot(b, x + 17, y + 11, "#8e3b35");
      dot(b, x + 12, y + 11, SKIN.shade);
    }
    const down = look === "down" ? 1 : 0;
    [10, 16].forEach((i, n) => {
      if (blink || (happy && n === 0 && hat.up > 0)) row(b, y + 7, x + i, x + i + 2, INK);
      else {
        box(b, x + i, y + 4 + down, 2, 4 - down, INK);
        dot(b, x + i, y + 4 + down, "#ffffff");
      }
      row(b, y + 2 + down, x + i - 1 + n, x + i + 1 + n, HAIR);
    });
  });
  tarbouche(to, x, y - hat.up, hat.sway);
}

function torso(to: Picture, cx: number, y: number) {
  const v = cx + 2;
  const height = TABLE - y;
  part(to, (b) => {
    for (let j = 0; j < height; j++) {
      const half = j === 0 ? 7 : j === 1 ? 9 : 10;
      row(b, y + j, cx - half, cx + half, SUIT.base);
      row(b, y + j, cx - half, cx - half + 3, SUIT.shade);
      if (j > 1) dot(b, cx + half - 1, y + j, SUIT.light);
    }
    for (let j = 0; j < 11; j++) row(b, y + j, v - Math.round(5 - (j * 5) / 11), v + Math.round(5 - (j * 5) / 11), "#ffffff");
    row(b, y + 1, v - 1, v + 1, TIE.base);
    dot(b, v, y + 2, TIE.shade);
    for (let j = 3; j < 10; j++) row(b, y + j, v - 1, v + (j < 9 ? 1 : 0), TIE.base);
    for (let j = 4; j < 9; j += 2) dot(b, v - 1 + (j % 4 ? 1 : 0), y + j, TIE.shade);
    for (let j = 0; j < 12; j++) {
      const half = Math.round(5 - (j * 5) / 11);
      const wide = j < 3 ? 1 + j : j < 5 ? 3 : j < 9 ? 2 : 1;
      row(b, y + j, v - half - wide, v - half - 1, SUIT.light);
      row(b, y + j, v + half + 1, v + half + Math.min(wide, 2), SUIT.light);
      dot(b, v - half - wide - 1, y + j, SUIT.shade);
      dot(b, v + half + Math.min(wide, 2) + 1, y + j, SUIT.shade);
    }
    for (let j = 12; j < height; j++) dot(b, v, y + j, SUIT.shade);
    dot(b, v - 2, y + 13, "#f0d9a0");
    dot(b, v - 2, y + 16, "#f0d9a0");
    row(b, y + 6, cx + 7, cx + 8, "#ffffff");
    dot(b, cx + 8, y + 5, TIE.base);
    row(b, y + 7, cx + 6, cx + 9, SUIT.shade);
  });
}

/** Shoulder, elbow, wrist. Gives back where the hand is. */
function arm(to: Picture, [shoulder, elbow, wrist]: [Point, Point, Point], far: boolean): Point {
  const length = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) || 1;
  const [ux, uy] = [(wrist[0] - elbow[0]) / length, (wrist[1] - elbow[1]) / length];
  const hand: Point = [Math.round(wrist[0] + ux * 5), Math.round(wrist[1] + uy * 5)];
  part(to, (b) => {
    const c = far ? SUIT.shade : SUIT.base;
    limb(b, shoulder, elbow, 6, c);
    limb(b, elbow, wrist, 5, c);
    if (!far) {
      limb(b, [shoulder[0] - 2, shoulder[1]], [elbow[0] - 2, elbow[1]], 1, SUIT.shade);
      limb(b, [shoulder[0] + 1, shoulder[1] - 1], [elbow[0] + 1, elbow[1] - 1], 1, SUIT.light);
    }
    const cuff: Point = [wrist[0] + ux * 2, wrist[1] + uy * 2];
    limb(b, cuff, cuff, 4, "#ffffff");
    box(b, hand[0] - 2, hand[1] - 1, 4, 4, SKIN.base);
    row(b, hand[1] + 2, hand[0] - 2, hand[0] + 1, SKIN.shade);
  });
  return hand;
}

// ---- one moment ---------------------------------------------------------------------------------

const between = (a: number, b: number, p: number) => a + (b - a) * p;

export function drawMoment({ act, t, p, lines, score }: Moment): Picture {
  wall ??= street();
  const to = wall.slice();
  const typing = act === "type";
  const stamping = act === "raise" || act === "slam" || act === "lift";
  const beat = Math.floor(t * 9);
  const flip = beat % 2;
  // Sips for three seconds out of nine.
  const sip = act === "wait" && t % 9 > 4 && t % 9 < 7;
  const hop = act === "show" ? [0, 2, 3, 2][Math.floor(t * 8) % 4] : act === "cheer" ? [0, 1][Math.floor(t * 8) % 2] : 0;
  const lean = act === "raise" ? Math.round(between(0, 6, p)) : act === "slam" ? 9 : act === "lift" ? Math.round(between(9, 0, p)) : 0;
  const shake = act === "slam" ? (p < 0.5 ? 2 : -1) : 0;
  const cx = MAN + lean;
  const neck = TABLE - 28 - hop + (typing ? Math.floor(t * 4.5) % 2 : act === "wait" || act === "proud" ? Math.floor(t * 1.4) % 2 : 0);
  // Up to the parasol and back, twice.
  const toss = act === "show" ? Math.round(Math.abs(Math.sin(p * Math.PI * 2)) * 11) : 0;

  birds(to, t);
  parasol(to, toss > 9 ? 2 : 0);
  inkPad(to);
  if (!stamping) stamp(to, 116, TABLE - 3);

  const near: [Point, Point, Point] =
    act === "show"
      ? [[cx - 10, neck + 5], [cx - 17, neck + 1], [cx - 16 + (hop ? 1 : 0), neck - 8]]
      : act === "proud"
        ? [[cx - 10, neck + 5], [cx - 17, neck + 13], [cx - 11, neck + 19]]
        : sip
          ? [[cx - 8, neck + 6], [cx - 1, neck + 17], [cx + 7, neck + 6]]
          : typing
            ? [[cx - 8, neck + 6], [cx - 3, neck + 18], [cx + 20, TABLE - 6 + (flip ? 2 : 0)]]
            : [[cx - 8, neck + 6], [cx - 6, neck + 17], [cx + 5, TABLE - 5]];
  const far: [Point, Point, Point] =
    act === "show"
      ? [[cx + 9, neck + 5], [cx + 16, neck + 1], [cx + 17 - (hop ? 1 : 0), neck - 8]]
      : act === "cheer"
        ? [[cx + 9, neck + 5], [cx + 16, neck + 4], [cx + 17, neck - 5]]
        : typing
          ? [[cx + 9, neck + 5], [cx + 13, neck + 14], [cx + 23, TABLE - 11 + (flip ? 0 : 2)]]
          : act === "proud"
            ? [[cx + 9, neck + 5], [cx + 15, neck + 13], [cx + 9, neck + 19]]
            : [[cx + 9, neck + 5], [cx + 13, neck + 14], [cx + 15, TABLE - 6]];

  if (!stamping) arm(to, far, true);
  const machine = () => {
    paper(to, { lines, score, typing, beat });
    typewriter(to, beat, typing);
  };
  if (stamping) {
    machine();
    // From high above the paper down onto it.
    const high: Point = [PAPER.middle - 8, 24];
    const rest: Point = [PAPER.middle, TABLE - 15 - PAPER.height + 30];
    const at: Point =
      act === "slam" ? rest : act === "raise" ? [between(70, high[0], p), between(52, high[1], p)] : [between(rest[0], 66, p), between(rest[1] - 6, 50, p)];
    const foot: Point = [Math.round(at[0]), Math.round(at[1])];
    if (act === "slam") {
      for (const [x, y] of [[-20, -6], [-21, 4], [20, -8], [21, 3], [-13, -17], [12, -18]]) limb(to, [foot[0] + x, foot[1] - 5 + y], [foot[0] + x * 1.3, foot[1] - 5 + y * 1.3], 2, "#f2c14b");
    }
    stamp(to, foot[0], foot[1]);
    const grip: Point = [foot[0] - 5, foot[1] - 9];
    arm(to, [[cx + 8, neck + 6], [between(cx + 8, grip[0], 0.5), Math.max(neck + 8, between(neck + 6, grip[1], 0.5) + 5)], grip], true);
  }
  torso(to, cx, neck);
  const sway = typing || act === "show" ? [0, -1, 0, 1][Math.floor(t * 6) % 4] : [0, 0, 1, 0][Math.floor(t * 1.5) % 4];
  head(
    to,
    cx - 8,
    neck - 15,
    { look: typing ? "down" : "paper", blink: Math.floor(t * 5) % 19 === 0 || sip, happy: ["cheer", "show", "proud"].includes(act) },
    { up: toss, sway }
  );
  if (!stamping) machine();
  table(to);
  if (sip) {
    arm(to, near, false);
    glass(to, cx + 13, neck - 5, t);
  } else {
    glass(to, 17, TABLE - 9, t);
    arm(to, near, false);
  }

  if (act === "show") {
    // Stars from the zellige rain down.
    for (let i = 0; i < 22; i++) {
      const x = (i * 47 + 9) % WIDTH;
      const y = ((i * 31) % 50) + p * 95 - 45;
      const c = ["#f2c14b", "#0b62c4", "#d1202f", "#1f7f6d"][i % 4];
      if (y < 12) continue;
      dot(to, x, y, c);
      if (i % 3) for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(to, x + a, y + d, c);
    }
  }
  return shake ? to.map((_, i) => to[Math.min(HEIGHT - 1, Math.max(0, Math.floor(i / WIDTH) - shake)) * WIDTH + (i % WIDTH)]) : to;
}

/** Puts the picture on a canvas of WIDTH by HEIGHT. */
export function show(c: CanvasRenderingContext2D, picture: Picture) {
  const image = c.createImageData(WIDTH, HEIGHT);
  const view = new Uint32Array(image.data.buffer);
  picture.forEach((color, i) => {
    if (!color) return;
    const n = parseInt(color.slice(1), 16);
    view[i] = 0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16);
  });
  c.putImageData(image, 0, 0);
}
