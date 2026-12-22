import React from "react";
import type { TemplateId } from "@/lib/schema";
import { tint } from "@/lib/templates";

const LINE = "#C9CDD4";

function Lines({ x, y, w, n, gap = 4 }: { x: number; y: number; w: number; n: number; gap?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x} y={y + i * gap} width={i === n - 1 ? w * 0.7 : w} height={1.6} fill={LINE} />
      ))}
    </>
  );
}

/** Small drawing of the layout, so people choose by shape rather than by name. */
export function LayoutThumb({ id, color }: { id: TemplateId; color: string }) {
  const soft = tint(color, 0.2);
  const blocks = [22, 40, 58];
  return (
    <svg viewBox="0 0 60 84" className="block w-full rounded-[4px] shadow-[0_0_0_1px_rgb(0_0_0/0.1)]" aria-hidden="true">
      <rect width="60" height="84" fill="#FFFFFF" />
      {id === "casablanca" ? (
        <>
          <rect width="20" height="84" fill={color} />
          <circle cx="10" cy="13" r="6.500" fill="#FFFFFF" />
          {[26, 42, 58].map((y) => (
            <g key={y} fill="#FFFFFF" opacity="0.75">
              <rect x="4" y={y} width="9" height="2" />
              <rect x="4" y={y + 4} width="12" height="1.400" />
              <rect x="4" y={y + 7} width="10" height="1.400" />
            </g>
          ))}
          <rect x="25" y="8" width="24" height="4" fill="#15171C" />
          {blocks.map((y) => (
            <g key={y}>
              <rect x="25" y={y} width="12" height="2.200" fill={color} />
              <Lines x={25} y={y + 5} w={30} n={3} />
            </g>
          ))}
        </>
      ) : id === "agadir" ? (
        <>
          <rect width="60" height="20" fill={color} />
          <circle cx="12" cy="10" r="6.500" fill="#FFFFFF" />
          <rect x="22" y="6" width="24" height="4" fill="#FFFFFF" />
          <rect x="22" y="12.500" width="16" height="1.800" fill="#FFFFFF" opacity="0.8" />
          {[26, 44, 62].map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="14" height="2.200" fill={color} />
              <Lines x={6} y={y + 5} w={48} n={3} />
            </g>
          ))}
        </>
      ) : id === "settat" ? (
        <>
          <rect x="6" y="6" width="10" height="10" rx="2" fill={soft} />
          <rect x="20" y="7" width="24" height="4" fill="#15171C" />
          <rect x="20" y="13" width="16" height="1.800" fill={LINE} />
          {blocks.map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="48" height="4" rx="1" fill={soft} />
              <Lines x={6} y={y + 6.5} w={48} n={3} gap={3.5} />
            </g>
          ))}
        </>
      ) : id === "rabat" ? (
        <>
          <rect x="6" y="7" width="26" height="4" fill="#15171C" />
          <rect x="6" y="13" width="18" height="1.800" fill={LINE} />
          {blocks.map((y) => (
            <g key={y}>
              <rect x="6" y={y - 3} width="48" height="0.600" fill={LINE} />
              <rect x="6" y={y} width="9" height="2.200" fill={color} />
              <Lines x={20} y={y} w={34} n={3} />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="6" y="7" width="26" height="4" fill="#15171C" />
          <rect x="6" y="13" width="18" height="1.800" fill={LINE} />
          <rect x="6" y="17" width="48" height="1" fill={color} />
          {(id === "compact" ? [21, 34, 47, 60] : blocks).map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="14" height="2.200" fill={color} />
              <Lines x={6} y={y + 4.5} w={48} n={3} gap={id === "compact" ? 2.6 : 4} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
