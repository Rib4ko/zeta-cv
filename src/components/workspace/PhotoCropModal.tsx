"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, X, ZoomIn } from "lucide-react";
import {
  computeSquareCropRect,
  DEFAULT_PHOTO_CROP,
  renderCroppedPhoto,
  type PhotoCrop,
} from "@/lib/parse-input";

const FRAME_SIZE = 248;

interface PhotoCropModalProps {
  rawDataUrl: string;
  initialCrop: PhotoCrop;
  /** Shows which corners a layout with a round photo will hide. */
  round?: boolean;
  onSave: (croppedDataUrl: string, crop: PhotoCrop) => void;
  onCancel: () => void;
}

export function PhotoCropModal({
  rawDataUrl,
  initialCrop,
  round = false,
  onSave,
  onCancel,
}: PhotoCropModalProps) {
  const [crop, setCrop] = useState<PhotoCrop>(initialCrop);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = rawDataUrl;
  }, [rawDataUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const rect = natural
    ? computeSquareCropRect(natural.w, natural.h, FRAME_SIZE, crop)
    : null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!natural) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: crop.offsetX,
      oy: crop.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || !natural || !rect) return;
    const maxOffsetX = Math.max(0, (rect.drawW - FRAME_SIZE) / 2);
    const maxOffsetY = Math.max(0, (rect.drawH - FRAME_SIZE) / 2);
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    const nextOx =
      maxOffsetX > 0 ? Math.max(-1, Math.min(1, start.ox + dx / maxOffsetX)) : 0;
    const nextOy =
      maxOffsetY > 0 ? Math.max(-1, Math.min(1, start.oy + dy / maxOffsetY)) : 0;

    setCrop((prev) => ({ ...prev, offsetX: nextOx, offsetY: nextOy }));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleApply = async () => {
    setIsSaving(true);
    try {
      const cropped = await renderCroppedPhoto(rawDataUrl, crop, 360);
      onSave(cropped, crop);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="zeta-no-print fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[340px] rounded-2xl border border-[#E5E5EA] bg-white p-5 shadow-[0_20px_50px_rgba(0,0,0,0.16)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Edit photo crop"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#1C1C1E]">Edit Photo Crop</h3>
            <p className="text-[12px] text-[#6E6E73]">Drag to reposition, use slider to zoom.</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-[#8E8E93] transition-colors hover:bg-[#F2F2F7] hover:text-[#1C1C1E]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: FRAME_SIZE, height: FRAME_SIZE }}
            className={`relative select-none overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] touch-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {rect && (
              <img
                src={rawDataUrl}
                alt="Crop preview"
                draggable={false}
                style={{
                  position: "absolute",
                  left: rect.x,
                  top: rect.y,
                  width: rect.drawW,
                  height: rect.drawH,
                  maxWidth: "none",
                }}
              />
            )}

            {round && (
              <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_120px_rgba(28,28,30,0.45)]" />
            )}

            {/* Subtle rule-of-thirds grid while dragging */}
            <div
              className={`pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity ${
                isDragging ? "opacity-100" : "opacity-0"
              }`}
            >
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/40" />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <ZoomIn className="h-4 w-4 shrink-0 text-[#6E6E73]" strokeWidth={1.6} />
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={crop.zoom}
            onChange={(e) => setCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
            className="ios-slider"
            aria-label="Zoom"
          />
          <span className="w-10 text-right text-[12px] font-medium text-[#3A3A3C] tabular-nums">
            {crop.zoom.toFixed(1)}×
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setCrop(DEFAULT_PHOTO_CROP)}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#6E6E73] transition-colors hover:bg-[#F2F2F7] hover:text-[#1C1C1E]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            Reset
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#3A3A3C] transition-colors hover:bg-[#F2F2F7]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isSaving || !natural}
              className="rounded-xl bg-[#007AFF] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#0066D6] disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Apply Crop"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
