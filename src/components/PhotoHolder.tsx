"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Problem } from "@/components/ui";
import { useCv } from "@/components/useWorkspace";
import { useT } from "@/lib/i18n/context";

const PHOTO_HIDDEN_KEY = "zeta_cv_photo_hidden";

function readPhotoHidden(): boolean {
  try {
    return localStorage.getItem(PHOTO_HIDDEN_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * The photo, or a place for one. Its X takes both away and leaves a small button, so the photo can
 * still be added later. `quiet` is for a screen that shows problems itself.
 */
export function PhotoHolder({ quiet = false }: { quiet?: boolean }) {
  const t = useT();
  const cv = useCv();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const addRef = useRef<HTMLButtonElement | null>(null);
  const photo = cv.doc.basics.photoDataUrl;
  const [hidden, setHidden] = useState(readPhotoHidden);
  const choose = () => inputRef.current?.click();

  const remember = (next: boolean) => {
    setHidden(next);
    try {
      if (next) localStorage.setItem(PHOTO_HIDDEN_KEY, "1");
      else localStorage.removeItem(PHOTO_HIDDEN_KEY);
    } catch {
      // Without storage the holder comes back on the next visit.
    }
  };
  // Someone who adds a photo wants the holder again, also for the next CV.
  useEffect(() => {
    if (photo) remember(false);
  }, [photo]);

  const takeAway = () => {
    if (photo) cv.removePhoto();
    remember(true);
    requestAnimationFrame(() => addRef.current?.focus({ preventScroll: true }));
  };

  return (
    <section aria-label={t.details.photo} className="flex flex-col items-center">
      {!photo && hidden ? (
        <button
          ref={addRef}
          type="button"
          onClick={choose}
          aria-label={t.photo.choose}
          className="flex min-h-11 items-center gap-2 rounded-full bg-fill px-5 text-[17px] font-medium text-tint"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          {t.details.photo}
        </button>
      ) : (
        <>
          <div className="relative">
            <button
              type="button"
              onClick={photo ? cv.adjustPhoto : choose}
              aria-label={photo ? t.photo.adjust : t.photo.choose}
              className="block h-28 w-28 overflow-hidden rounded-full bg-[#d9d9df] text-white"
            >
              {photo ? (
                <img src={photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <svg viewBox="0 0 112 112" fill="currentColor" className="h-full w-full" aria-hidden="true">
                  <circle cx="56" cy="43" r="20" />
                  <path d="M16 112c0-23 17-38 40-38s40 15 40 38z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={takeAway}
              aria-label={t.photo.remove}
              title={t.photo.remove}
              className="group absolute -end-2 -top-2 grid h-11 w-11 place-items-center rounded-full"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-2 text-white ring-2 ring-canvas group-hover:bg-danger">
                <X className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              </span>
            </button>
          </div>
          {photo ? (
            <button
              type="button"
              onClick={choose}
              className="mt-1 min-h-11 rounded-[10px] px-3 text-[16px] text-tint hover:bg-tint-soft"
            >
              {t.photo.replace}
            </button>
          ) : (
            <p className="mt-2.5 text-center text-[17px] leading-snug" aria-hidden="true">
              {t.details.photo}
              <span className="block text-[15px] text-ink-2">{t.common.optional}</span>
            </p>
          )}
        </>
      )}
      {!quiet && <Problem>{cv.problem}</Problem>}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) cv.choosePhoto(file);
        }}
      />
    </section>
  );
}
