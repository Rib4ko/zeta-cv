"use client";

import React, { useMemo } from "react";
import type { ResumeDocument, TemplateId } from "@/lib/schema";
import { SECTION_LABELS, segmentBidiText } from "@/lib/language";
import { A4_HEIGHT_PX, layoutVarsToCssObject, type LayoutVars } from "@/lib/autofit";
import { buildPublicFontFaceCss, getResumeCss } from "@/lib/render-standalone-html";
import { ICON_PATHS, TEMPLATE_LAYOUTS, type IconKey, type SectionKey } from "@/lib/templates";

interface ResumeSheetProps {
  doc: ResumeDocument;
  template: TemplateId;
  accent?: string | null;
  vars: LayoutVars;
  pageMode: "single" | "multi";
  showChanges: boolean;
  sheetRef: React.RefObject<HTMLElement | null>;
  onChange: (next: ResumeDocument) => void;
  onEditPhoto?: () => void;
}

function BidiText({ text, isRtl }: { text: string; isRtl: boolean }) {
  if (!isRtl) return <>{text}</>;
  const segs = segmentBidiText(text, true);
  return (
    <>
      {segs.map((seg, i) =>
        seg.ltr ? (
          <span key={i} dir="ltr" className="bidi-iso">
            {seg.text}
          </span>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

/**
 * Editable plain-text span that never injects rich HTML, stray newlines, or bullet artifacts.
 */
function Editable({
  value,
  isRtl,
  multiline = false,
  className,
  onCommit,
}: {
  value: string;
  isRtl: boolean;
  multiline?: boolean;
  className?: string;
  onCommit: (next: string) => void;
}) {
  return (
    <span
      className={className}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onPaste={(e) => {
        e.preventDefault();
        const plain = e.clipboardData.getData("text/plain").replace(/\r?\n/g, " ").trim();
        document.execCommand("insertText", false, plain);
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === "Enter") {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      }}
      onBlur={(e) => {
        const cleaned = (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim();
        if (cleaned !== value) onCommit(cleaned);
      }}
      title="Click to edit inline"
    >
      <BidiText text={value} isRtl={isRtl} />
    </span>
  );
}

function Icon({ name }: { name: IconKey }) {
  return (
    <svg className="zeta-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

type ListKey = "experience" | "projects" | "education";

export function ResumeSheet({
  doc,
  template,
  accent,
  vars,
  pageMode,
  showChanges,
  sheetRef,
  onChange,
  onEditPhoto,
}: ResumeSheetProps) {
  const isRtl = doc.direction === "rtl";
  const labels = SECTION_LABELS[doc.language];
  const layout = TEMPLATE_LAYOUTS[template];
  const twoColumns = layout.aside.length > 0;
  const cssVars = useMemo(() => layoutVarsToCssObject(vars), [vars]);
  const styleText = useMemo(
    () => getResumeCss(template, isRtl, buildPublicFontFaceCss(), accent),
    [template, isRtl, accent]
  );

  const flaggedMap = useMemo(() => {
    const map = new Map<string, { type: string; ungrounded: boolean; reason: string }>();
    for (const c of doc.aiChanges) {
      map.set(c.revised.slice(0, 48).toLowerCase(), {
        type: c.changeType,
        ungrounded: Boolean(c.ungroundedClaim),
        reason: c.reason,
      });
    }
    return map;
  }, [doc.aiChanges]);

  const findChange = (text: string) => {
    if (!showChanges) return undefined;
    const key = text.slice(0, 48).toLowerCase();
    return flaggedMap.get(key);
  };

  const contactEntries: { key: string; icon: IconKey; value: string; forceLtr: boolean }[] = [
    { key: "location", icon: "location" as const, value: doc.basics.location, forceLtr: false },
    { key: "phone", icon: "phone" as const, value: doc.basics.phone, forceLtr: isRtl },
    { key: "email", icon: "email" as const, value: doc.basics.email, forceLtr: isRtl },
    ...doc.basics.links.map((link, idx) => ({
      key: `link-${idx}`,
      icon: "link" as const,
      value: link,
      forceLtr: isRtl,
    })),
  ].filter((c) => c.value.trim().length > 0);

  const updateBasic = (field: "name" | "headline" | "location" | "phone" | "email", val: string) => {
    onChange({ ...doc, basics: { ...doc.basics, [field]: val } });
  };

  const updateContact = (key: string, val: string) => {
    if (key.startsWith("link-")) {
      const idx = Number(key.replace("link-", ""));
      const links = [...doc.basics.links];
      links[idx] = val;
      onChange({ ...doc, basics: { ...doc.basics, links } });
      return;
    }
    updateBasic(key as "location" | "phone" | "email", val);
  };

  const patchItem = <K extends ListKey>(
    key: K,
    idx: number,
    patch: Partial<ResumeDocument[K][number]>
  ) => {
    onChange({
      ...doc,
      [key]: doc[key].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    });
  };

  const patchSkills = (idx: number, items: string[]) => {
    onChange({
      ...doc,
      skills: doc.skills.map((group, i) => (i === idx ? { ...group, items } : group)),
    });
  };

  const splitList = (value: string, separator: string) =>
    value
      .split(separator)
      .map((x) => x.trim())
      .filter(Boolean);

  const text = (value: string, onCommit: (next: string) => void, multiline = false) => (
    <Editable value={value} isRtl={isRtl} multiline={multiline} onCommit={onCommit} />
  );

  const contacts = contactEntries.length > 0 && (
    <div className="zeta-contacts">
      {contactEntries.map((c, idx) => {
        const field = (
          <Editable
            value={c.value}
            isRtl={c.forceLtr ? false : isRtl}
            onCommit={(v) => updateContact(c.key, v)}
          />
        );
        const dir = c.forceLtr ? "ltr" : undefined;
        return layout.contactIcons ? (
          <span key={c.key} className="zeta-nw">
            <Icon name={c.icon} />
            <span dir={dir}>{field}</span>
          </span>
        ) : (
          <React.Fragment key={c.key}>
            {idx > 0 && <span className="zeta-sep">|</span>}
            <span className="zeta-nw" dir={dir}>
              {field}
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );

  const photo = doc.basics.photoDataUrl && (
    <img
      className={`zeta-photo ${onEditPhoto ? "cursor-pointer transition-opacity hover:opacity-85" : ""}`}
      src={doc.basics.photoDataUrl}
      alt=""
      title={onEditPhoto ? "Click to edit crop" : undefined}
      onClick={onEditPhoto}
    />
  );

  /** Side panels are narrow, so lists get one line per item there. */
  const lineList = (key: "certifications" | "languages") => {
    const items = doc[key];
    if (items.length === 0) return null;
    if (!twoColumns) {
      return (
        <p className="zeta-summary">
          {text(items.join(" · "), (v) => onChange({ ...doc, [key]: splitList(v, "·") }))}
        </p>
      );
    }
    return items.map((item, idx) => (
      <p key={idx} className="zeta-line">
        {text(item, (v) =>
          onChange({ ...doc, [key]: items.flatMap((x, i) => (i === idx ? splitList(v, "·") : [x])) })
        )}
      </p>
    ));
  };

  /** Body of each section, or nothing when the résumé has no content for it. */
  const bodies: Record<SectionKey, () => React.ReactNode> = {
    contact: () => contacts,
    summary: () =>
      doc.summary && (
        <p className="zeta-summary">
          {text(doc.summary, (v) => onChange({ ...doc, summary: v }), true)}
        </p>
      ),
    experience: () =>
      doc.experience.length > 0 &&
      doc.experience.map((exp, expIdx) => (
        <article key={exp.id} className="zeta-entry">
          <div className="zeta-entry-head">
            <div className="zeta-entry-title">
              <strong>{text(exp.role, (v) => patchItem("experience", expIdx, { role: v }))}</strong>
              <span className="zeta-dot">·</span>
              <span className="zeta-company">
                {text(exp.company, (v) => patchItem("experience", expIdx, { company: v }))}
              </span>
            </div>
            <div className="zeta-period" dir="ltr">
              <Editable
                value={exp.period}
                isRtl={false}
                onCommit={(v) => patchItem("experience", expIdx, { period: v })}
              />
            </div>
          </div>
          {exp.location && (
            <div className="zeta-loc">
              {text(exp.location, (v) => patchItem("experience", expIdx, { location: v }))}
            </div>
          )}
          {exp.bullets.length > 0 && (
            <ul className="zeta-bullets">
              {exp.bullets.map((bullet, bIdx) => {
                const chg = findChange(bullet);
                return (
                  <li key={bIdx} className="relative">
                    {text(
                      bullet,
                      (v) =>
                        patchItem("experience", expIdx, {
                          bullets: exp.bullets.map((b, i) => (i === bIdx ? v : b)),
                        }),
                      true
                    )}
                    {chg && (
                      <span
                        title={chg.reason}
                        className={`zeta-no-print ms-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                          chg.ungrounded ? "bg-amber-500" : "bg-[#007AFF]"
                        }`}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      )),
    projects: () =>
      doc.projects.length > 0 &&
      doc.projects.map((proj, pIdx) => (
        <article key={proj.id} className="zeta-entry compact">
          <div className="zeta-entry-title">
            <strong>{text(proj.name, (v) => patchItem("projects", pIdx, { name: v }))}</strong>
            {proj.meta && (
              <>
                <span className="zeta-dot">·</span>
                <span className="zeta-meta">
                  {text(proj.meta, (v) => patchItem("projects", pIdx, { meta: v }))}
                </span>
              </>
            )}
          </div>
          {proj.description && (
            <p className="zeta-desc">
              {text(proj.description, (v) => patchItem("projects", pIdx, { description: v }), true)}
            </p>
          )}
        </article>
      )),
    education: () =>
      doc.education.length > 0 &&
      doc.education.map((edu, eIdx) => (
        <article key={edu.id} className="zeta-entry compact">
          <div className="zeta-entry-head">
            <div>
              <div className="zeta-entry-title">
                <strong>{text(edu.degree, (v) => patchItem("education", eIdx, { degree: v }))}</strong>
              </div>
              <div className="zeta-company">
                {text(`${edu.school}${edu.location ? ` — ${edu.location}` : ""}`, (v) => {
                  const [school, ...rest] = v.split("—");
                  patchItem("education", eIdx, {
                    school: school.trim(),
                    location: rest.join("—").trim(),
                  });
                })}
              </div>
            </div>
            <div className="zeta-period" dir="ltr">
              <Editable
                value={edu.period}
                isRtl={false}
                onCommit={(v) => patchItem("education", eIdx, { period: v })}
              />
            </div>
          </div>
          {edu.details && (
            <p className="zeta-desc">
              {text(edu.details, (v) => patchItem("education", eIdx, { details: v }), true)}
            </p>
          )}
        </article>
      )),
    skills: () =>
      doc.skills.length > 0 &&
      doc.skills.map((sk, sIdx) =>
        layout.skillChips ? (
          <div key={sIdx} className="zeta-skill-row">
            <div className="zeta-skill-grp">{sk.group}</div>
            <div className="zeta-chips">
              {sk.items.map((item, iIdx) => (
                <span key={`${iIdx}-${item}`} className="zeta-chip" dir="auto">
                  {/* Clearing a chip removes it; typing a comma splits it into two. */}
                  <Editable
                    value={item}
                    isRtl={false}
                    onCommit={(v) =>
                      patchSkills(
                        sIdx,
                        sk.items.flatMap((x, i) => (i === iIdx ? splitList(v, ",") : [x]))
                      )
                    }
                  />
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div key={sIdx} className="zeta-skill-row">
            <span className="zeta-skill-grp">{sk.group}:</span>{" "}
            <span className="zeta-skill-items" dir="ltr">
              <Editable
                value={sk.items.join(", ")}
                isRtl={false}
                onCommit={(v) => patchSkills(sIdx, splitList(v, ","))}
              />
            </span>
          </div>
        )
      ),
    certifications: () => lineList("certifications"),
    languages: () => lineList("languages"),
  };

  const section = (key: SectionKey) => {
    const body = bodies[key]();
    if (!body) return null;
    return (
      <section key={key} className="zeta-section">
        <h2 className="zeta-h2">
          {layout.headingIcons && <Icon name={key} />}
          <span>{labels[key]}</span>
        </h2>
        <div className="zeta-body">{body}</div>
      </section>
    );
  };

  const mainColumn = (
    <>
      <header className="zeta-header">
        {layout.photo === "start" && photo}
        <div className="zeta-header-text">
          <div className="zeta-name">{text(doc.basics.name, (v) => updateBasic("name", v))}</div>
          {doc.basics.headline && (
            <div className="zeta-headline">
              {text(doc.basics.headline, (v) => updateBasic("headline", v))}
            </div>
          )}
          {!twoColumns && contacts}
        </div>
        {layout.photo === "end" && photo}
      </header>
      {layout.main.map(section)}
    </>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styleText }} />
      <main
        ref={sheetRef}
        id="zeta-resume-sheet"
        lang={doc.language}
        dir={doc.direction}
        className="zeta-sheet relative rounded-[2px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_12px_32px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.04] outline-none"
        style={{
          ...cssVars,
          minHeight: pageMode === "single" ? `${A4_HEIGHT_PX}px` : undefined,
        }}
      >
        {pageMode === "multi" && (
          <div
            aria-hidden="true"
            className="zeta-no-print pointer-events-none absolute inset-x-0 border-b border-dashed border-[#007AFF]/40"
            style={{ top: "297mm" }}
          >
            <span className="absolute right-2 -top-4 rounded bg-[#EAF3FF] px-1.5 py-0.5 text-[9px] font-medium text-[#007AFF]">
              Page 2 break
            </span>
          </div>
        )}
        {twoColumns ? (
          <div className="zeta-cols">
            <div className="zeta-main">{mainColumn}</div>
            <aside className="zeta-aside">
              {photo}
              {layout.aside.map(section)}
            </aside>
          </div>
        ) : (
          mainColumn
        )}
      </main>
    </>
  );
}
