"use client";

import React, { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui";
import { useT } from "@/lib/i18n/context";

/** The top of the home page: how Zeta CV works, in a short video, and the way to the two choices below. */
export function Hero({ startId }: { startId: string }) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

  // Browsers only start a video by itself when it is silent. People who asked for less motion or
  // less mobile data press play.
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    videoRef.current?.play().catch(() => {});
  }, []);

  function listen() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.currentTime = 0;
    video.play().catch(() => {});
  }

  function start() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(startId)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  }

  return (
    <section className="zeta-no-print flex flex-col items-center gap-4 px-4 pb-4 pt-4 lg:pt-6">
      {/* No wider than what keeps the button under it on screen. */}
      <div className="relative w-full max-w-[min(960px,max(480px,calc((100dvh-var(--header)-130px)*16/9)))]">
        <video
          ref={videoRef}
          src="/video/hero.mp4"
          poster="/video/hero-poster.jpg"
          aria-label={t.hero.video}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          className="aspect-video w-full rounded-[18px] bg-surface shadow-[0_18px_50px_rgb(0_0_0/0.14)]"
        />
        {muted && (
          <button
            type="button"
            onClick={listen}
            className="absolute end-3 top-3 flex min-h-11 items-center gap-2 rounded-full bg-ink/85 px-4 text-[15px] font-semibold text-white hover:bg-ink"
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            {t.hero.sound}
          </button>
        )}
      </div>
      <Button onClick={start} className="w-full max-w-[320px]">
        {t.hero.cta}
      </Button>
    </section>
  );
}
