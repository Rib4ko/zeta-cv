"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Dialog, SliderRow } from "@/components/ui";
import { useT } from "@/lib/i18n/context";
import {
  computeSquareCropRect,
  renderCroppedPhoto,
  type PhotoCrop,
} from "@/lib/parse-input";

const FRAME_SIZE = 248;

interface PhotoCropDialogProps {
  rawDataUrl: string;
  initialCrop: PhotoCrop;
  /** Shows which corners a layout with a round photo will hide. */
  round?: boolean;
  onSave: (croppedDataUrl: string, crop: PhotoCrop) => void;
  onCancel: () => void;
}

export function PhotoCropDialog({
  rawDataUrl,
  initialCrop,
  round = false,
  onSave,
  onCancel,
}: PhotoCropDialogProps) {
  const t = useT();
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
    <Dialog title={t.photo.adjustTitle} onClose={onCancel}>
      <p className="mb-4 text-center text-[16px] text-ink-2">{t.photo.adjustHelp}</p>
      <div className="flex justify-center" dir="ltr">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: FRAME_SIZE, height: FRAME_SIZE }}
            className={`relative select-none overflow-hidden rounded-[14px] bg-fill touch-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {rect && (
              <img
                src={rawDataUrl}
                alt=""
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
      <div className="mt-4 rounded-[14px] bg-surface">
        <SliderRow
          label={t.photo.zoom}
          display={`${crop.zoom.toFixed(1)}×`}
          min={1}
          max={3}
          step={0.02}
          value={crop.zoom}
          onChange={(zoom) => setCrop((prev) => ({ ...prev, zoom }))}
        />
      </div>
      <div className="mt-4 flex gap-3">
        <Button variant="gray" className="flex-1" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button className="flex-1" busy={isSaving} disabled={!natural} onClick={handleApply}>
          {t.photo.save}
        </Button>
      </div>
    </Dialog>
  );
}
