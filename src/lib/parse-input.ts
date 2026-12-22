"use client";

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const ext = name.split(".").pop() ?? "";

  if (ext === "txt" || ext === "md" || file.type === "text/plain") {
    return (await file.text()).trim();
  }

  if (ext === "docx" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const mammoth = await import("mammoth");
    const buffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buffer });
    return res.value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  if (ext === "pdf" || file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      // Load worker from matching CDN version so Next.js doesn't fail bundling pdf.worker
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
    }
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data }).promise;
    const pages: string[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      // Group text items by approximate baseline Y so reading lines stay intact
      const lines: { y: number; items: { x: number; str: string }[] }[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const txt = item.str;
        if (!txt.trim()) continue;
        const transform = item.transform as number[];
        const x = transform[4] ?? 0;
        const y = Math.round((transform[5] ?? 0) / 3) * 3;
        let line = lines.find((l) => Math.abs(l.y - y) <= 3);
        if (!line) {
          line = { y, items: [] };
          lines.push(line);
        }
        line.items.push({ x, str: txt });
      }
      lines.sort((a, b) => b.y - a.y);
      const text = lines
        .map((l) =>
          l.items
            .sort((a, b) => a.x - b.x)
            .map((it) => it.str.trim())
            .join(" ")
        )
        .join("\n");
      pages.push(text);
    }

    return pages.join("\n\n").replace(/[ \t]{2,}/g, " ").trim();
  }

  throw new Error(`Unsupported file type (.${ext || "unknown"}). Please upload a PDF, DOCX, or TXT file.`);
}

export interface PhotoCrop {
  zoom: number; // 1.0 .. 3.0
  offsetX: number; // -1.0 .. 1.0 (pan ratio across available overflow)
  offsetY: number; // -1.0 .. 1.0
}

export const DEFAULT_PHOTO_CROP: PhotoCrop = { zoom: 1, offsetX: 0, offsetY: 0 };

/**
 * Loads an image from a File and scales it down only if its longest edge exceeds 1200px,
 * preserving the full uncropped aspect ratio so the user can re-crop anytime.
 */
export async function loadRawProfilePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, or WebP).");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = url;
    });

    const maxEdge = 1200;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.92);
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

/**
 * Crops the uploaded portrait image to a centered square (max 360px) and compresses it
 * to JPEG so local storage and embedded PDF payloads stay tiny and crisp.
 */
export async function processProfilePhoto(file: File): Promise<string> {
  const raw = await loadRawProfilePhoto(file);
  return renderCroppedPhoto(raw, DEFAULT_PHOTO_CROP, 360);
}
