import React from "react";
import { AUTHOR } from "@/lib/author";

/** Who makes the app. The headline stays in English, as its author wrote it. */
export function MadeBy({ label, className }: { label: string; className?: string }) {
  return (
    <p className={className}>
      {label}{" "}
      <a href={AUTHOR.url} target="_blank" rel="author noreferrer" className="inline-block py-2 font-semibold text-tint underline underline-offset-2">
        <bdi>{AUTHOR.name}</bdi>
      </a>
      <span dir="ltr" className="block text-start rtl:text-right">{AUTHOR.headline}</span>
    </p>
  );
}
