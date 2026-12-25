/** Draws a stadium stand where every person holds a sheet, and all sheets together spell a word. */

const LETTER = "#f7f3ea";
const GROUND = "#1f4fd1";
const GOLD = "#ffc21a";
const CONCRETE = "#3f3d42";
const STEP = "#343237";
// The crowd stays in the shade, so the raised sheets can be read.
const SKIN = ["#8f6a50", "#7a543c", "#9c7a62", "#684634", "#a08470", "#866048"];
const TOPS = ["#27304a", "#303238", "#573229", "#6f685d", "#3a4a60", "#1e2024", "#565a61", "#443a50"];
const HAIR = ["#16110e", "#1f1612", "#2a1d18", "#4a4640"];

/** The same person sits in the same place every time. */
function chance(a: number, b: number): number {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface Stand {
  cols: number;
  rows: number;
  /** True where the sheet is part of a letter. */
  letters: boolean[];
}

/** Longer names need a finer stand to stay readable. `ratio` is the height for a width of 1. */
export function buildStand(word: string, ratio: number): Stand {
  const cols = Math.max(52, Math.min(88, [...word].length * 9 + 10));
  const rows = Math.round((cols * ratio) / 1.35);
  const scale = 6;
  const canvas = document.createElement("canvas");
  canvas.width = cols * scale;
  // A place is higher than it is wide, so measure in square pixels.
  canvas.height = Math.round(rows * 1.35 * scale);
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const letters = new Array<boolean>(cols * rows).fill(false);
  if (!c || !word) return { cols, rows, letters };
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const font = (size: number) => (c.font = `700 ${size}px Inter, Tajawal, Arial, sans-serif`);
  font(100);
  const size = c.measureText(word);
  const high = size.actualBoundingBoxAscent + size.actualBoundingBoxDescent;
  const wide = size.actualBoundingBoxLeft + size.actualBoundingBoxRight;
  const room = { w: canvas.width - 5 * scale, h: canvas.height - 9 * scale };
  // Tall letters read better from far away, so a long word is stretched, but not out of shape.
  const x = room.w / wide;
  const y = Math.min(room.h / high, x * 1.9);
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(Math.min(x, y * 1.15), y);
  c.fillText(word, (size.actualBoundingBoxLeft - size.actualBoundingBoxRight) / 2, (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2);
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
  const cellH = canvas.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      let ink = 0;
      let seen = 0;
      for (let py = Math.floor(r * cellH); py < Math.floor((r + 1) * cellH); py++) {
        for (let px = k * scale; px < (k + 1) * scale; px++) {
          ink += data[(py * canvas.width + px) * 4 + 3];
          seen += 255;
        }
      }
      letters[r * cols + k] = ink / seen > 0.5;
    }
  }
  return { cols, rows, letters };
}

/** Whether this person holds their sheet up. The people in the letters are a bit quicker, so the word is readable early. */
export const isUp = (stand: Stand, i: number, share: number) =>
  chance(i, stand.cols) < (stand.letters[i] ? 1 - (1 - share) ** 1.8 : share);

/**
 * One picture of the stand. `up` says how far each sheet is raised, from 0 to 1, and `hop` how far
 * that person jumps, in heights of a person.
 */
export function drawStand(
  c: CanvasRenderingContext2D,
  stand: Stand,
  box: { x: number; y: number; width: number; height: number },
  { up, hop, gold }: { up: (i: number) => number; hop?: (col: number) => number; gold: boolean }
) {
  const { cols, rows, letters } = stand;
  const w = box.width / cols;
  const h = box.height / rows;
  c.save();
  c.beginPath();
  c.rect(box.x, box.y, box.width, box.height);
  c.clip();
  c.fillStyle = CONCRETE;
  c.fillRect(box.x, box.y, box.width, box.height);
  c.fillStyle = STEP;
  for (let r = 0; r < rows; r++) c.fillRect(box.x, box.y + (r + 0.78) * h, box.width, h * 0.22);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const i = r * cols + k;
      const raised = up(i);
      const x = box.x + k * w;
      const y = box.y + r * h - (hop ? hop(k) * h * raised : 0);
      if (raised < 0.98) {
        c.fillStyle = TOPS[Math.floor(chance(i, 3) * TOPS.length)];
        c.fillRect(x + w * 0.14, y + h * 0.58, w * 0.72, h * 0.42);
        c.fillStyle = HAIR[Math.floor(chance(i, 5) * HAIR.length)];
        c.fillRect(x + w * 0.26, y + h * 0.16, w * 0.48, h * 0.26);
        c.fillStyle = SKIN[Math.floor(chance(i, 7) * SKIN.length)];
        c.fillRect(x + w * 0.3, y + h * 0.28, w * 0.4, h * 0.3);
      }
      if (raised > 0.02) {
        const tall = h * 0.92 * raised;
        c.fillStyle = letters[i] ? (gold ? GOLD : LETTER) : GROUND;
        c.fillRect(x + w * 0.05, y + h * 0.96 - tall, w * 0.9, tall);
        // Sheets never hang quite the same, which is what makes a tifo look alive.
        c.fillStyle = `rgb(0 0 0 / ${(chance(i, 11) * (letters[i] ? 0.09 : 0.2)).toFixed(3)})`;
        c.fillRect(x + w * 0.05, y + h * 0.96 - tall, w * 0.9, tall);
      }
    }
  }
  c.restore();
}
