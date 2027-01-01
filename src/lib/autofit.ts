import type { ResumeDocument, TemplateId } from "./schema";
import { shownLink } from "./edit-resume";

export interface LayoutVars {
  fs: number; // body font size in pt
  lh: number; // unitless line height
  eg: number; // entry bottom gap in pt
  sg: number; // section top gap in pt
  mv: number; // vertical page margin in mm
  mh: number; // horizontal page margin in mm
  lg: number; // bullet bottom gap in pt
}

export interface LayoutOverrides {
  fontScale: number; // 0.85 .. 1.15
  density: number; // 0 (spacious) .. 1 (compact)
  marginMm: number; // 9 .. 18
}

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A4_HEIGHT_PX = (A4_HEIGHT_MM * 96) / 25.4; // ~1122.52px at 96dpi

/**
 * Maps normalized scale t ∈ [0 (most compact) .. 1 (most spacious)] to balanced typography vars.
 */
export function varsAtScale(t: number, template: TemplateId): LayoutVars {
  const clamped = Math.max(0, Math.min(1, t));
  if (template === "compact") {
    return {
      fs: 7.4 + clamped * 1.9,
      lh: 1.24 + clamped * 0.2,
      eg: 3.2 + clamped * 3.8,
      sg: 5.5 + clamped * 5.0,
      mv: 8.5 + clamped * 4.5,
      mh: 10.5 + clamped * 4.0,
      lg: 1.0 + clamped * 1.2,
    };
  }
  if (template === "modern") {
    return {
      fs: 7.7 + clamped * 2.1,
      lh: 1.28 + clamped * 0.22,
      eg: 4.0 + clamped * 4.8,
      sg: 6.5 + clamped * 6.5,
      mv: 9.0 + clamped * 5.5,
      mh: 11.0 + clamped * 4.5,
      lg: 1.2 + clamped * 1.6,
    };
  }
  // classic
  return {
    fs: 7.6 + clamped * 2.2,
    lh: 1.25 + clamped * 0.22,
    eg: 3.6 + clamped * 4.5,
    sg: 6.0 + clamped * 6.0,
    mv: 8.5 + clamped * 5.5,
    mh: 10.5 + clamped * 4.5,
    lg: 1.1 + clamped * 1.5,
  };
}

export function applyOverrides(base: LayoutVars, ov?: Partial<LayoutOverrides>): LayoutVars {
  if (!ov) return base;
  const fsMul = ov.fontScale ?? 1;
  const d = ov.density ?? 0.5; // 0 = spacious, 1 = compact
  const gapMul = 1.25 - d * 0.5;
  return {
    fs: Number((base.fs * fsMul).toFixed(2)),
    lh: Number(Math.max(1.18, Math.min(1.62, base.lh * (1.08 - d * 0.14))).toFixed(3)),
    eg: Number((base.eg * gapMul).toFixed(2)),
    sg: Number((base.sg * gapMul).toFixed(2)),
    mv: ov.marginMm !== undefined ? ov.marginMm : Number(base.mv.toFixed(2)),
    mh: ov.marginMm !== undefined ? Math.min(19, ov.marginMm + 1.5) : Number(base.mh.toFixed(2)),
    lg: Number((base.lg * gapMul).toFixed(2)),
  };
}

export function layoutVarsToCssObject(vars: LayoutVars): Record<string, string> {
  return {
    "--fs": `${vars.fs.toFixed(2)}pt`,
    "--lh": `${vars.lh.toFixed(3)}`,
    "--eg": `${vars.eg.toFixed(2)}pt`,
    "--sg": `${vars.sg.toFixed(2)}pt`,
    "--mv": `${vars.mv.toFixed(2)}mm`,
    "--mh": `${vars.mh.toFixed(2)}mm`,
    "--lg": `${vars.lg.toFixed(2)}pt`,
  };
}

export function layoutVarsToInlineCss(vars: LayoutVars): string {
  const obj = layoutVarsToCssObject(vars);
  return Object.entries(obj)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
}

/** How wide letters are in the CV's font (Inter), in em, rounded up. Tajawal is narrower. */
const LETTER_WIDTHS: [letters: string, em: number][] = [
  ["ijlI.:", 0.29],
  ["frt/", 0.38],
  ["1-_", 0.46],
  ["acksvxyzJL7", 0.575],
  ["bdeghnopqu235689", 0.62],
  ["CDGHNOQU", 0.77],
  ["mw", 0.88],
  ["MW@%", 0.99],
];
const textEm = (text: string) =>
  [...text].reduce((sum, ch) => sum + (LETTER_WIDTHS.find(([letters]) => letters.includes(ch))?.[1] ?? 0.69), 0);

/** A longer link would make the phone number tiny, so it goes onto two lines instead. */
const LONGEST_LINK_EM = 20;

/**
 * The widest contact that must stay on one line, in em with its icon. An e-mail cut in two is
 * hard to copy, and software reading the PDF gets half of it, so the side panel makes its contacts
 * small enough for this width.
 */
export function contactEm({ email, links }: ResumeDocument["basics"]): number {
  const widths = [textEm(email.trim()), ...links.map((link) => textEm(shownLink(link))).filter((em) => em <= LONGEST_LINK_EM)];
  return Number((Math.max(...widths) + 1.1).toFixed(2));
}

/**
 * Runs a 10-step binary search on a real DOM A4 sheet element to fit content neatly
 * on one A4 page without overflow or awkward empty bottom gaps.
 */
export function binarySearchOnePageFit(
  sheetEl: HTMLElement,
  template: TemplateId,
  overrides?: Partial<LayoutOverrides>
): { vars: LayoutVars; scale: number; fillPct: number; overflow: boolean } {
  const target = A4_HEIGHT_PX - 4; // 4px safety margin so Chromium never spills a blank page 2
  const apply = (v: LayoutVars) => {
    const css = layoutVarsToCssObject(v);
    for (const [k, val] of Object.entries(css)) {
      sheetEl.style.setProperty(k, val);
    }
  };

  // Temporarily clear minHeight and measure unscaled layout height (scrollHeight)
  // so CSS transform: scale(...) on a parent wrapper never distorts the fit calculation.
  const prevMinHeight = sheetEl.style.minHeight;
  sheetEl.style.minHeight = "0px";
  // Blank fields are hints that never reach the PDF, so they must not take up room here either.
  sheetEl.classList.add("zeta-measure");

  let lo = 0;
  let hi = 1;
  let best = 0;
  let bestVars = applyOverrides(varsAtScale(0, template), overrides);

  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    const candidate = applyOverrides(varsAtScale(mid, template), overrides);
    apply(candidate);
    const h = sheetEl.scrollHeight;
    if (h <= target) {
      best = mid;
      bestVars = candidate;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  apply(bestVars);
  const finalH = sheetEl.scrollHeight;
  sheetEl.style.minHeight = prevMinHeight;
  sheetEl.classList.remove("zeta-measure");
  return {
    vars: bestVars,
    scale: Number(best.toFixed(3)),
    fillPct: Number(((finalH / A4_HEIGHT_PX) * 100).toFixed(1)),
    overflow: finalH > A4_HEIGHT_PX,
  };
}
