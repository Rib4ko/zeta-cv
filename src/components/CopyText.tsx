"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Browsers inside other apps, such as Instagram's, can refuse the first way. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(box);
    box.select();
    const copied = document.execCommand("copy");
    box.remove();
    return copied;
  }
}

/** Lines of a CV that people can take with one tap. */
export function CopyText({ lines, copy, copied }: { lines: string[]; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  const Icon = done ? Check : Copy;
  return (
    <div className="mt-3 rounded-[14px] bg-surface p-4 pb-1.5">
      {lines.length === 1 ? (
        <p dir="auto" className="text-[17px] leading-relaxed">{lines[0]}</p>
      ) : (
        <ul className="list-disc space-y-1.5 ps-5 text-[17px] leading-snug marker:text-tint">
          {lines.map((line) => (
            <li key={line} dir="auto">{line}</li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={async () => setDone(await copyToClipboard(lines.join("\n")))}
        className="-ms-2 mt-1 flex min-h-11 items-center gap-1.5 rounded-[10px] px-2 text-[15px] font-semibold text-tint hover:bg-tint-soft"
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        <span role="status">{done ? copied : copy}</span>
      </button>
    </div>
  );
}
