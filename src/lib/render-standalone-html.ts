import type { ResumeDocument, TemplateId } from "./schema";
import { SECTION_LABELS, escapeHtml, renderBidiHtml } from "./language";
import { hasText, orderSections, withoutBlanks } from "./edit-resume";
import { layoutVarsToInlineCss, type LayoutVars } from "./autofit";
import {
  ICON_PATHS,
  resolveTheme,
  TEMPLATE_LAYOUTS,
  tint,
  type IconKey,
  type SectionKey,
  type TemplateTheme,
} from "./templates";

/** Rules that only the newer layouts need, on top of the shared base below. */
function getLayoutCss(template: TemplateId, isRtl: boolean, th: TemplateTheme): string {
  const layout = TEMPLATE_LAYOUTS[template];
  const soft = tint(th.accent, 0.11);
  const plainHeading = `
.zeta-h2 { text-transform: none; letter-spacing: 0; font-size: calc(var(--fs, 9.2pt) * 1.12); }`;
  const shared = `
.zeta-icon { width: 1.1em; height: 1.1em; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
${layout.headingIcons ? ".zeta-h2 { display: flex; align-items: center; gap: 4.5pt; }" : ""}
${layout.contactIcons ? ".zeta-contacts { gap: 2pt 10pt; } .zeta-contacts .zeta-nw { display: inline-flex; align-items: center; gap: 3.5pt; }" : ""}
.zeta-chips { display: flex; flex-wrap: wrap; gap: 3pt; margin-top: 2pt; }
.zeta-chip { background: ${soft}; color: ${th.accent}; font-weight: 500; font-size: calc(var(--fs, 9.2pt) * 0.92); line-height: 1.3; padding: 1.6pt 6pt; border-radius: 8pt; unicode-bidi: isolate; }`;

  if (template === "rabat") {
    return `${plainHeading}
.zeta-header { padding-bottom: 0; margin-bottom: 0; }
.zeta-sep { display: none; }
.zeta-contacts { gap: 1.5pt 11pt; }
.zeta-section {
  display: grid;
  grid-template-columns: 23% minmax(0, 1fr);
  column-gap: 12pt;
  border-top: 0.75pt solid ${th.rule};
  margin-top: calc(var(--sg, 10pt) * 0.85);
  padding-top: calc(var(--sg, 10pt) * 0.85);
}
.zeta-h2 { margin: 0; padding: 0; border: 0; line-height: 1.3; }`;
  }
  if (template === "settat") {
    return `${shared}${plainHeading}
.zeta-header { padding-bottom: 0; }
.zeta-photo { width: 25mm; height: 25mm; }
.zeta-h2 { background: ${soft}; border: 0; border-radius: 3pt; padding: 2.6pt 6pt; margin-bottom: 5pt; }`;
  }
  if (template === "agadir") {
    return `${shared}${plainHeading}
.zeta-header {
  background: ${th.accent};
  color: #FFFFFF;
  gap: 18px;
  justify-content: flex-start;
  margin: calc(var(--mv, 12mm) * -1) calc(var(--mh, 14mm) * -1) 0;
  padding: calc(var(--mv, 12mm) * 0.85) var(--mh, 14mm);
}
.zeta-headline, .zeta-contacts { color: #FFFFFF; }
.zeta-photo { width: 30mm; height: 30mm; border: 1.6mm solid #FFFFFF; }
.zeta-h2 { border: 0; padding: 0; }`;
  }
  if (template === "casablanca") {
    const side = "34%";
    const from = isRtl ? "left" : "right";
    return `${shared}${plainHeading}
.zeta-sheet {
  padding: 0;
  isolation: isolate;
  background: linear-gradient(to ${from}, ${th.accent} ${side}, #FFFFFF ${side});
}
.zeta-cols { display: grid; grid-template-columns: ${side} minmax(0, 1fr); }
/* The main column comes first in the file so parsers read the name before the side panel. */
.zeta-main { grid-column: 2; grid-row: 1; padding: var(--mv, 12mm) calc(var(--mh, 14mm) * 0.8); }
.zeta-aside { grid-column: 1; grid-row: 1; padding: var(--mv, 12mm) calc(var(--mh, 14mm) * 0.55); color: #FFFFFF; }
.zeta-main, .zeta-aside { box-decoration-break: clone; -webkit-box-decoration-break: clone; }
.zeta-header { padding-bottom: 0; }
.zeta-h2 { border: 0; padding: 0; }
.zeta-aside .zeta-photo { display: block; width: 40mm; height: 40mm; margin: 0 auto; border: 1.6mm solid #FFFFFF; }
.zeta-aside .zeta-h2 { color: #FFFFFF; border-bottom: 0.75pt solid rgba(255, 255, 255, 0.45); padding-bottom: 3pt; margin-bottom: 5pt; }
.zeta-aside > .zeta-section:first-child .zeta-h2 { margin-top: 0; }
.zeta-aside .zeta-contacts { flex-direction: column; align-items: flex-start; color: #FFFFFF; margin-top: 0; font-size: calc(var(--fs, 9.2pt) * 0.92); }
.zeta-aside .zeta-nw { white-space: normal; overflow-wrap: anywhere; }
.zeta-aside .zeta-skill-row { margin-bottom: 5pt; }
.zeta-aside .zeta-skill-grp, .zeta-aside .zeta-line { color: #FFFFFF; }
.zeta-aside .zeta-chip { background: rgba(255, 255, 255, 0.18); color: #FFFFFF; }
.zeta-line { margin: 0 0 2pt; }
@media print {
  .zeta-sheet { background: none; }
  /* A fixed box repeats on every printed page, so the panel always reaches the bottom edge. */
  .zeta-sheet::before {
    content: "";
    position: fixed;
    z-index: -1;
    top: 0;
    bottom: 0;
    ${isRtl ? "right" : "left"}: 0;
    width: 71.4mm;
    background: ${th.accent};
  }
}`;
  }
  return "";
}

export function getResumeCss(
  template: TemplateId,
  isRtl: boolean,
  fontFaceCss: string,
  accent?: string | null
): string {
  const th = resolveTheme(template, accent);
  const fontStack = isRtl
    ? `'${th.arabicFont}', 'Inter', sans-serif`
    : `'Inter', '${th.arabicFont}', sans-serif`;

  return `
${fontFaceCss}
@page { size: A4; margin: 0; }
.zeta-sheet {
  box-sizing: border-box;
  width: 210mm;
  background: #FFFFFF;
  color: #1F2937;
  font-family: ${fontStack};
  font-size: var(--fs, 9.2pt);
  line-height: var(--lh, 1.42);
  padding: var(--mv, 12mm) var(--mh, 14mm);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  /* Repeat the page margins on every printed page, not just the first. */
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.zeta-sheet *, .zeta-sheet *::before, .zeta-sheet *::after {
  box-sizing: border-box;
}
.zeta-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding-bottom: ${template === "compact" ? "5pt" : "7pt"};
  border-bottom: ${th.headerBorderWidth} solid ${th.accent};
  margin-bottom: 2pt;
}
.zeta-header-text { min-width: 0; flex: 1; }
.zeta-name {
  font-size: calc(var(--fs, 9.2pt) * ${template === "compact" ? "1.95" : "2.08"});
  font-weight: 700;
  color: ${th.nameColor};
  line-height: 1.14;
  letter-spacing: ${isRtl ? "0" : "-0.015em"};
}
.zeta-headline {
  font-size: calc(var(--fs, 9.2pt) * 1.13);
  font-weight: 500;
  color: ${th.accent};
  margin-top: 2pt;
}
.zeta-contacts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5pt 5pt;
  font-size: calc(var(--fs, 9.2pt) * 0.87);
  color: #4B5563;
  margin-top: 4pt;
}
.zeta-sep { color: #9CA3AF; }
.zeta-nw { white-space: nowrap; unicode-bidi: isolate; }
.bidi-iso { unicode-bidi: isolate; }
.zeta-photo {
  width: ${template === "compact" ? "17mm" : "20mm"};
  height: ${template === "compact" ? "17mm" : "20mm"};
  border-radius: ${th.photoRadius};
  object-fit: cover;
  border: 0.6pt solid #E5E7EB;
  flex-shrink: 0;
}
.zeta-section { margin: 0; }
.zeta-h2 {
  font-size: calc(var(--fs, 9.2pt) * 0.99);
  font-weight: 700;
  color: ${th.accent};
  margin: var(--sg, 10pt) 0 4pt;
  padding-bottom: 1.8pt;
  border-bottom: 0.75pt solid ${th.rule};
  break-after: avoid;
  page-break-after: avoid;
  ${isRtl ? "" : "text-transform: uppercase; letter-spacing: 0.05em;"}
}
.zeta-summary { margin: 0; color: #374151; }
.zeta-entry {
  margin: 0 0 var(--eg, 7pt);
  break-inside: avoid;
  page-break-inside: avoid;
}
.zeta-entry.compact { margin-bottom: calc(var(--eg, 7pt) * 0.62); }
.zeta-entry:last-child { margin-bottom: 0; }
.zeta-entry-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
}
.zeta-entry-title {
  font-size: calc(var(--fs, 9.2pt) * 1.02);
  color: #111827;
}
.zeta-entry-title strong { font-weight: 700; }
.zeta-company { color: #374151; font-weight: 500; }
.zeta-dot { color: #9CA3AF; padding: 0 1px; }
.zeta-period {
  font-size: calc(var(--fs, 9.2pt) * 0.88);
  color: #4B5563;
  white-space: nowrap;
  unicode-bidi: isolate;
}
.zeta-loc {
  font-size: calc(var(--fs, 9.2pt) * 0.87);
  color: #6B7280;
  margin: 1pt 0 2pt;
}
.zeta-meta {
  font-size: calc(var(--fs, 9.2pt) * 0.88);
  color: #4B5563;
}
.zeta-desc {
  margin: 1.5pt 0 0;
  color: #374151;
}
.zeta-bullets {
  margin: 2pt 0 0;
  padding: 0;
  padding-inline-start: 13pt;
  list-style-type: disc;
}
.zeta-bullets li {
  margin: 0 0 var(--lg, 2pt);
  color: #1F2937;
}
.zeta-bullets li::marker {
  color: ${th.bulletColor};
  font-size: 0.78em;
}
.zeta-bullets li:last-child { margin-bottom: 0; }
.zeta-skill-row {
  margin: 0 0 calc(var(--lg, 2pt) * 1.15);
}
.zeta-skill-row:last-child { margin-bottom: 0; }
.zeta-skill-grp { font-weight: 700; color: #111827; }
.zeta-skill-items { color: #374151; unicode-bidi: isolate; }
${getLayoutCss(template, isRtl, th)}
@media print {
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #FFFFFF !important;
  }
  body * { visibility: hidden; }
  .zeta-sheet, .zeta-sheet * { visibility: visible; }
  .zeta-sheet {
    position: absolute;
    left: 0;
    top: 0;
    width: 210mm !important;
    box-shadow: none !important;
    border: none !important;
    margin: 0 !important;
    transform: none !important;
  }
  .zeta-no-print { display: none !important; }
}
`;
}

export function buildPublicFontFaceCss(): string {
  return `
@font-face { font-family: 'Inter'; src: url('/fonts/Inter-Regular.ttf') format('truetype'); font-weight: 400; font-style: normal; font-display: block; }
@font-face { font-family: 'Inter'; src: url('/fonts/Inter-Medium.ttf') format('truetype'); font-weight: 500; font-style: normal; font-display: block; }
@font-face { font-family: 'Inter'; src: url('/fonts/Inter-SemiBold.ttf') format('truetype'); font-weight: 600; font-style: normal; font-display: block; }
@font-face { font-family: 'Inter'; src: url('/fonts/Inter-Bold.ttf') format('truetype'); font-weight: 700; font-style: normal; font-display: block; }
@font-face { font-family: 'Tajawal'; src: url('/fonts/Tajawal-Regular.ttf') format('truetype'); font-weight: 400; font-style: normal; font-display: block; }
@font-face { font-family: 'Tajawal'; src: url('/fonts/Tajawal-Bold.ttf') format('truetype'); font-weight: 700; font-style: normal; font-display: block; }
@font-face { font-family: 'Noto Sans Arabic'; src: url('/fonts/NotoSansArabic-Regular.ttf') format('truetype'); font-weight: 400; font-style: normal; font-display: block; }
@font-face { font-family: 'Noto Sans Arabic'; src: url('/fonts/NotoSansArabic-Bold.ttf') format('truetype'); font-weight: 700; font-style: normal; font-display: block; }
`;
}

function iconHtml(key: IconKey): string {
  return `<svg class="zeta-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[key]}"/></svg>`;
}

/**
 * Renders a self-contained HTML5 document for headless Chromium PDF export.
 * Shares the exact CSS & structure as `ResumeSheet.tsx` for 1:1 WYSIWYG parity.
 */
export function renderStandaloneResumeHtml(args: {
  doc: ResumeDocument;
  template: TemplateId;
  accent?: string | null;
  vars: LayoutVars;
  fontFaceCss: string;
}): string {
  const { template, accent, vars, fontFaceCss } = args;
  const doc = withoutBlanks(args.doc);
  const isRtl = doc.direction === "rtl";
  const labels = SECTION_LABELS[doc.language];
  const layout = TEMPLATE_LAYOUTS[template];
  const twoColumns = layout.aside.length > 0;
  const t = (s: string) => renderBidiHtml(s, isRtl);

  const dot = (before: string, after: string) =>
    hasText(before) && hasText(after) ? '<span class="zeta-dot">·</span>' : "";

  const contactItems: { icon: IconKey; value: string }[] = [
    { icon: "location" as const, value: doc.basics.location },
    { icon: "phone" as const, value: doc.basics.phone },
    { icon: "email" as const, value: doc.basics.email },
    ...doc.basics.links.map((value) => ({ icon: "link" as const, value })),
  ]
    .map((c) => ({ ...c, value: c.value.trim() }))
    .filter((c) => c.value);

  const contactsHtml = contactItems
    .map(({ icon, value }) => {
      const dir = isRtl && /[@+/.]/.test(value) ? ' dir="ltr"' : "";
      return layout.contactIcons
        ? `<span class="zeta-nw">${iconHtml(icon)}<span${dir}>${escapeHtml(value)}</span></span>`
        : `<span class="zeta-nw"${dir}>${escapeHtml(value)}</span>`;
    })
    .join(layout.contactIcons ? "" : '<span class="zeta-sep">|</span>');

  const photoHtml = doc.basics.photoDataUrl
    ? `<img class="zeta-photo" src="${escapeHtml(doc.basics.photoDataUrl)}" alt="" />`
    : "";

  /** Body of each section, or an empty string when the résumé has nothing for it. */
  const bodies: Record<SectionKey, () => string> = {
    contact: () => (contactsHtml ? `<div class="zeta-contacts">${contactsHtml}</div>` : ""),
    summary: () => (doc.summary.trim() ? `<p class="zeta-summary">${t(doc.summary)}</p>` : ""),
    experience: () =>
      doc.experience
        .map(
          (e) => `<article class="zeta-entry">
  <div class="zeta-entry-head">
    <div class="zeta-entry-title"><strong>${t(e.role)}</strong>${dot(e.role, e.company)}<span class="zeta-company">${t(e.company)}</span></div>
    <div class="zeta-period" dir="ltr">${escapeHtml(e.period)}</div>
  </div>
  ${e.location.trim() ? `<div class="zeta-loc">${t(e.location)}</div>` : ""}
  ${
    e.bullets.length > 0
      ? `<ul class="zeta-bullets">${e.bullets.map((b) => `<li>${t(b)}</li>`).join("")}</ul>`
      : ""
  }
</article>`
        )
        .join(""),
    projects: () =>
      doc.projects
        .map(
          (p) => `<article class="zeta-entry compact">
  <div class="zeta-entry-title"><strong>${t(p.name)}</strong>${p.meta.trim() ? `${dot(p.name, p.meta)}<span class="zeta-meta">${t(p.meta)}</span>` : ""}</div>
  ${p.description.trim() ? `<p class="zeta-desc">${t(p.description)}</p>` : ""}
</article>`
        )
        .join(""),
    education: () =>
      doc.education
        .map(
          (ed) => `<article class="zeta-entry compact">
  <div class="zeta-entry-head">
    <div><div class="zeta-entry-title"><strong>${t(ed.degree)}</strong></div><div class="zeta-company">${[ed.school, ed.location].filter(hasText).map(t).join(" — ")}</div></div>
    <div class="zeta-period" dir="ltr">${escapeHtml(ed.period)}</div>
  </div>
  ${ed.details.trim() ? `<p class="zeta-desc">${t(ed.details)}</p>` : ""}
</article>`
        )
        .join(""),
    skills: () =>
      doc.skills
        .map((s) =>
          layout.skillChips
            ? `<div class="zeta-skill-row">${s.group.trim() ? `<div class="zeta-skill-grp">${t(s.group)}</div>` : ""}<div class="zeta-chips">${s.items.map((item) => `<span class="zeta-chip" dir="auto">${escapeHtml(item)}</span>`).join(" ")}</div></div>`
            : `<div class="zeta-skill-row">${s.group.trim() ? `<span class="zeta-skill-grp">${t(s.group)}${s.items.length > 0 ? ":" : ""}</span> ` : ""}<span class="zeta-skill-items" dir="ltr">${escapeHtml(s.items.join(", "))}</span></div>`
        )
        .join(""),
    certifications: () => lineList(doc.certifications),
    languages: () => lineList(doc.languages),
  };

  /** Side panels are narrow, so lists get one line per item there. */
  function lineList(items: string[]): string {
    if (items.length === 0) return "";
    return twoColumns
      ? items.map((x) => `<p class="zeta-line">${t(x)}</p>`).join("")
      : `<p class="zeta-summary">${items.map((x) => t(x)).join(" · ")}</p>`;
  }

  const section = (key: SectionKey) => {
    const body = bodies[key]();
    if (!body) return "";
    return `<section class="zeta-section"><h2 class="zeta-h2">${layout.headingIcons ? iconHtml(key) : ""}<span>${escapeHtml(labels[key])}</span></h2><div class="zeta-body">${body}</div></section>`;
  };

  const headerHtml = `<header class="zeta-header">
      ${layout.photo === "start" ? photoHtml : ""}
      <div class="zeta-header-text">
        <div class="zeta-name">${t(doc.basics.name)}</div>
        ${doc.basics.headline.trim() ? `<div class="zeta-headline">${t(doc.basics.headline)}</div>` : ""}
        ${contactsHtml && !twoColumns ? `<div class="zeta-contacts">${contactsHtml}</div>` : ""}
      </div>
      ${layout.photo === "end" ? photoHtml : ""}
    </header>`;
  const mainHtml = `${headerHtml}${orderSections(layout.main, doc.sectionOrder).map(section).join("")}`;
  const contentHtml = twoColumns
    ? `<div class="zeta-cols"><div class="zeta-main">${mainHtml}</div><aside class="zeta-aside">${photoHtml}${orderSections(layout.aside, doc.sectionOrder).map(section).join("")}</aside></div>`
    : mainHtml;

  const css = getResumeCss(template, isRtl, fontFaceCss, accent);

  return `<!doctype html>
<html lang="${doc.language}" dir="${doc.direction}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(doc.basics.name || "Resume")}</title>
<style>
html, body { margin: 0; padding: 0; background: #FFFFFF; }
${css}
</style>
</head>
<body>
  <main class="zeta-sheet" dir="${doc.direction}" style="${layoutVarsToInlineCss(vars)}">
    ${contentHtml}
  </main>
</body>
</html>`;
}
