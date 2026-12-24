"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { MAX_IMPORT_PICTURES, MAX_PDF_BYTES, MAX_PDF_PAGES } from "./import-limits";
import type { LlmFile } from "./llm/types";

/** The version for older browsers, with its worker from our own site. */
async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc ||= new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
  return pdfjs;
}

export type FileKind = "pdf" | "word" | "text" | "picture";

/** What kind of CV this is, or null when the app can't read it. */
export function fileKind({ name, type }: Pick<File, "name" | "type">): FileKind | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf" || type === "application/pdf") return "pdf";
  if (ext === "docx") return "word";
  if (ext === "txt" || ext === "md" || type === "text/plain") return "text";
  if (type.startsWith("image/") && type !== "image/svg+xml") return "picture";
  return null;
}

export interface CvFile {
  /** The words found in the file. Empty when they can't be trusted. */
  text: string;
  /** What the AI reads itself. Empty for Word and text files, whose words are all there. */
  files: LlmFile[];
}

/** Opens an uploaded CV. Throws when the file is damaged, locked or of another kind. */
export async function readCvFile(file: File): Promise<CvFile> {
  switch (fileKind(file)) {
    case "text":
      return { text: (await file.text()).trim(), files: [] };
    case "word": {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return { text: value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), files: [] };
    }
    case "picture":
      return { text: "", files: [fromDataUrl(await shrinkPicture(file, 2000, 0.85))] };
    case "pdf":
      return readPdf(file);
    default:
      throw new Error("Unsupported file type.");
  }
}

function fromDataUrl(url: string): LlmFile {
  const [head, data] = url.split(",");
  return { mimeType: head.slice("data:".length, head.indexOf(";")), data };
}

async function readPdf(file: File): Promise<CvFile> {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const { items } = await (await doc.getPage(i)).getTextContent();
      pages.push(linesOfPage(items.filter((item) => "str" in item)));
    }
    const text = pages.join("\n\n").replace(/[ \t]{2,}/g, " ").trim();
    const files =
      file.size <= MAX_PDF_BYTES && doc.numPages <= MAX_PDF_PAGES
        ? [{ mimeType: "application/pdf", data: await toBase64(file) }]
        : await picturesOf(doc);
    return { text: isTrustworthy(text) ? text : "", files };
  } finally {
    await doc.loadingTask.destroy();
  }
}

/** Puts pieces of text at about the same height back on one line. */
export function linesOfPage(items: { str: string; transform: number[] }[]): string {
  const lines: { y: number; items: { x: number; str: string }[] }[] = [];
  for (const { str, transform } of items) {
    if (!str.trim()) continue;
    const y = Math.round((transform[5] ?? 0) / 3) * 3;
    let line = lines.find((l) => Math.abs(l.y - y) <= 3);
    if (!line) {
      line = { y, items: [] };
      lines.push(line);
    }
    line.items.push({ x: transform[4] ?? 0, str });
  }
  return lines
    .sort((a, b) => b.y - a.y)
    .map((l) => l.items.sort((a, b) => a.x - b.x).map((it) => it.str.trim()).join(" "))
    .join("\n");
}

/** Arabic comes out of a PDF backwards, and often as loose letters. */
export function isTrustworthy(pdfText: string): boolean {
  const letters = pdfText.match(/\p{L}/gu)?.length ?? 0;
  const arabic = pdfText.match(/[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/g)?.length ?? 0;
  return letters > 0 && arabic / letters < 0.2;
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** For a PDF too large to send: its first pages, as pictures. */
async function picturesOf(doc: PDFDocumentProxy): Promise<LlmFile[]> {
  const pictures: LlmFile[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, MAX_IMPORT_PICTURES); i++) {
    const page = await doc.getPage(i);
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1600 / Math.max(width, height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    pictures.push(fromDataUrl(canvas.toDataURL("image/jpeg", 0.8)));
  }
  return pictures;
}

export interface PhotoCrop {
  zoom: number; // 1.0 .. 3.0
  offsetX: number; // -1.0 .. 1.0 (pan ratio across available overflow)
  offsetY: number; // -1.0 .. 1.0
}

export const DEFAULT_PHOTO_CROP: PhotoCrop = { zoom: 1, offsetX: 0, offsetY: 0 };

/**
 * Loads a photo at no more than 1200px on its longest edge, uncropped, so the user can re-crop it
 * at any time.
 */
export async function loadRawProfilePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, or WebP).");
  }
  return shrinkPicture(file, 1200, 0.92);
}

/** A picture as a JPEG, scaled down when its longest edge is over `maxEdge`. */
async function shrinkPicture(file: File, maxEdge: number, quality: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = url;
    });
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    // A see-through picture would turn black as a JPEG.
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Computes exact draw geometry (width, height, x, y) for fitting an image inside a square
 * frame of `frameSize` using cover scaling + normalized zoom/pan offsets.
 * Shared between the interactive crop modal preview and the canvas exporter.
 */
export function computeSquareCropRect(
  naturalWidth: number,
  naturalHeight: number,
  frameSize: number,
  crop: PhotoCrop
): { drawW: number; drawH: number; x: number; y: number } {
  const baseScale = Math.max(frameSize / naturalWidth, frameSize / naturalHeight);
  const scale = baseScale * Math.max(1, Math.min(3, crop.zoom));
  const drawW = naturalWidth * scale;
  const drawH = naturalHeight * scale;
  const maxOffsetX = Math.max(0, (drawW - frameSize) / 2);
  const maxOffsetY = Math.max(0, (drawH - frameSize) / 2);
  const ox = Math.max(-1, Math.min(1, crop.offsetX)) * maxOffsetX;
  const oy = Math.max(-1, Math.min(1, crop.offsetY)) * maxOffsetY;
  return {
    drawW,
    drawH,
    x: (frameSize - drawW) / 2 + ox,
    y: (frameSize - drawH) / 2 + oy,
  };
}

/**
 * Renders the cropped square avatar (default 360×360 JPEG) from the raw uncropped image.
 */
export async function renderCroppedPhoto(
  rawDataUrl: string,
  crop: PhotoCrop,
  outSize = 360
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not load photo for cropping."));
    el.src = rawDataUrl;
  });

  const rect = computeSquareCropRect(img.naturalWidth, img.naturalHeight, outSize, crop);
  const canvas = document.createElement("canvas");
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, outSize, outSize);
  ctx.drawImage(img, rect.x, rect.y, rect.drawW, rect.drawH);
  return canvas.toDataURL("image/jpeg", 0.9);
}
