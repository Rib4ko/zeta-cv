"use client";

import React, { useLayoutEffect, useMemo, useRef } from "react";
import type { ResumeDocument, TemplateId } from "@/lib/schema";
import { FIELD_HINTS, renderBidiHtml, SECTION_LABELS } from "@/lib/language";
import { A4_HEIGHT_PX, layoutVarsToCssObject, type LayoutVars } from "@/lib/autofit";
import {
  entryHasContent,
  hasText,
  orderSections,
  parsePath,
  sectionHasContent,
  type ListKey,
  type ResumePath,
} from "@/lib/edit-resume";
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
  /** The part being edited. Its blank optional fields are shown so they can be filled in. */
  selected: ResumePath | null;
  onSelect: (path: ResumePath | null) => void;
  onSplitBullet: (index: number, bullet: number, before: string, after: string) => void;
  onRemoveBlankBullet: (index: number, bullet: number) => void;
}

/** Blank parts stay visible as grey hints on screen, but are never measured, printed or exported. */
const ghost = (...values: string[]) => (values.every(hasText) ? "" : "zeta-ghost");

const cleanText = (value: string) => value.replace(/\s+/g, " ").trim();

/**
 * Editable plain-text span that never injects rich HTML, stray newlines, or bullet artifacts.
 */
function Editable({
  value,
  hint,
  field,
  isRtl,
  multiline = false,
  onCommit,
  onEnter,
  onBackspaceBlank,
}: {
  value: string;
  hint: string;
  field?: string;
  isRtl: boolean;
  multiline?: boolean;
  onCommit: (next: string) => void;
  onEnter?: (before: string, after: string) => void;
  onBackspaceBlank?: () => void;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  // React rewrites the field whenever this object changes, even with the same text inside. Keep the
  // same object between renders, or an autosave would wipe what is being typed.
  const html = useMemo(() => ({ __html: renderBidiHtml(value, isRtl) }), [value, isRtl]);

  // Typing changes the page behind React's back. Once a field is left, show the stored text again.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el !== document.activeElement && el.textContent !== value) el.innerHTML = html.__html;
  });

  return (
    <span
      ref={ref}
      className="zeta-field"
      contentEditable
      spellCheck={false}
      role="textbox"
      aria-multiline={multiline}
      aria-label={hint}
      data-hint={hint}
      data-field={field}
      dangerouslySetInnerHTML={html}
      onPaste={(e) => {
        e.preventDefault();
        const plain = e.clipboardData.getData("text/plain").replace(/\r?\n/g, " ").trim();
        document.execCommand("insertText", false, plain);
      }}
      onKeyDown={(e) => {
        const el = e.currentTarget;
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter" && onEnter) {
          e.preventDefault();
          const caret = window.getSelection();
          if (!caret?.rangeCount) return;
          const { startContainer, startOffset, endContainer, endOffset } = caret.getRangeAt(0);
          const range = document.createRange();
          range.selectNodeContents(el);
          range.setEnd(startContainer, startOffset);
          const before = range.toString();
          range.selectNodeContents(el);
          range.setStart(endContainer, endOffset);
          onEnter(cleanText(before), cleanText(range.toString()));
        } else if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          el.blur();
        } else if (e.key === "Backspace" && onBackspaceBlank && !hasText(el.textContent ?? "")) {
          e.preventDefault();
          onBackspaceBlank();
        }
      }}
      onBlur={(e) => {
        const cleaned = cleanText(e.currentTarget.textContent ?? "");
        if (cleaned !== value) onCommit(cleaned);
        else if (!cleaned) e.currentTarget.innerHTML = "";
      }}
      title="Click to edit inline"
    />
  );
}

function Icon({ name }: { name: IconKey }) {
  return (
    <svg className="zeta-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

type EntryKey = Exclude<ListKey, "languages" | "certifications">;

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
  selected,
  onSelect,
  onSplitBullet,
  onRemoveBlankBullet,
}: ResumeSheetProps) {
  const isRtl = doc.direction === "rtl";
  const labels = SECTION_LABELS[doc.language];
  const hints = FIELD_HINTS[doc.language];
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

  const isOpen = (section: ResumePath["section"], index?: number) =>
    selected?.section === section && (index === undefined || selected.index === index);
  const basicsOpen =
    isOpen("header") || isOpen("contact") || Boolean(doc.openBlanks?.includes("header"));

  const allContacts: { key: string; icon: IconKey; value: string; hint: string; forceLtr: boolean }[] = [
    { key: "location", icon: "location" as const, value: doc.basics.location, hint: hints.city, forceLtr: false },
    { key: "phone", icon: "phone" as const, value: doc.basics.phone, hint: hints.phone, forceLtr: isRtl },
    { key: "email", icon: "email" as const, value: doc.basics.email, hint: hints.email, forceLtr: isRtl },
    ...doc.basics.links.map((link, idx) => ({
      key: `link-${idx}`,
      icon: "link" as const,
      value: link,
      hint: hints.link,
      forceLtr: isRtl,
    })),
  ];
  const contactEntries = allContacts.filter((c) => hasText(c.value) || basicsOpen);
  /** The PDF only has separators between filled-in items, so any other one counts as blank. */
  const separatorGhost = (values: string[], idx: number) =>
    values.slice(0, idx).some(hasText) ? ghost(values[idx]) : "zeta-ghost";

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

  const patchItem = <K extends EntryKey>(
    key: K,
    idx: number,
    patch: Partial<ResumeDocument[K][number]>
  ) => {
    onChange({
      ...doc,
      [key]: doc[key].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    });
  };

  const splitList = (value: string, separator: string) =>
    value
      .split(separator)
      .map((x) => x.trim())
      .filter(Boolean);

  const text = (
    value: string,
    hint: string,
    onCommit: (next: string) => void,
    options: { multiline?: boolean; field?: string } = {}
  ) => <Editable value={value} hint={hint} isRtl={isRtl} onCommit={onCommit} {...options} />;

  const contacts = contactEntries.length > 0 && (
    <div className="zeta-contacts">
      {contactEntries.map((c, idx) => {
        const field = (
          <Editable
            value={c.value}
            hint={c.hint}
            field={c.key}
            isRtl={c.forceLtr ? false : isRtl}
            onCommit={(v) => updateContact(c.key, v)}
          />
        );
        const dir = c.forceLtr ? "ltr" : undefined;
        return layout.contactIcons ? (
          <span key={c.key} className={`zeta-nw ${ghost(c.value)}`}>
            <Icon name={c.icon} />
            <span dir={dir}>{field}</span>
          </span>
        ) : (
          <React.Fragment key={c.key}>
            {idx > 0 && (
              <span
                className={`zeta-sep ${separatorGhost(
                  contactEntries.map((x) => x.value),
                  idx
                )}`}
              >
                |
              </span>
            )}
            <span className={`zeta-nw ${ghost(c.value)}`} dir={dir}>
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
    const hint = key === "languages" ? hints.language : hints.certification;
    const field = (item: string, idx: number) =>
      text(item, hint, (v) => {
        const parts = splitList(v, "·");
        onChange({
          ...doc,
          [key]: items.flatMap((x, i) => (i === idx ? (parts.length ? parts : [""]) : [x])),
        });
      });
    if (twoColumns) {
      return items.map((item, idx) => (
        <p key={idx} data-node={`${key}.${idx}`} className={`zeta-line ${ghost(item)}`}>
          {field(item, idx)}
        </p>
      ));
    }
    return (
      <p className="zeta-summary">
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <span className={separatorGhost(items, idx)}>{" · "}</span>}
            <span data-node={`${key}.${idx}`} className={ghost(item)}>
              {field(item, idx)}
            </span>
          </React.Fragment>
        ))}
      </p>
    );
  };

  /** Marks an entry so it can be selected, and hides it from the PDF fit while it is blank. */
  const entryProps = (key: ListKey, idx: number, className: string) => ({
    "data-node": `${key}.${idx}`,
    className: `${className} ${entryHasContent(doc, key, idx) ? "" : "zeta-ghost"}`,
  });

  const period = (value: string, onCommit: (next: string) => void) => (
    <div className={`zeta-period ${ghost(value)}`} dir="ltr">
      <Editable value={value} hint={hints.period} isRtl={false} onCommit={onCommit} />
    </div>
  );

  const bodies: Record<SectionKey, () => React.ReactNode> = {
    contact: () => contacts,
    summary: () => (
      <p className="zeta-summary">
        {text(doc.summary, hints.summary, (v) => onChange({ ...doc, summary: v }), {
          multiline: true,
          field: "summary",
        })}
      </p>
    ),
    experience: () =>
      doc.experience.map((exp, expIdx) => (
        <article key={expIdx} {...entryProps("experience", expIdx, "zeta-entry")}>
          <div className="zeta-entry-head">
            <div className="zeta-entry-title">
              <strong className={ghost(exp.role)}>
                {text(exp.role, hints.role, (v) => patchItem("experience", expIdx, { role: v }))}
              </strong>
              <span className={`zeta-dot ${ghost(exp.role, exp.company)}`}>·</span>
              <span className={`zeta-company ${ghost(exp.company)}`}>
                {text(exp.company, hints.company, (v) =>
                  patchItem("experience", expIdx, { company: v })
                )}
              </span>
            </div>
            {period(exp.period, (v) => patchItem("experience", expIdx, { period: v }))}
          </div>
          {(hasText(exp.location) || isOpen("experience", expIdx)) && (
            <div className={`zeta-loc ${ghost(exp.location)}`}>
              {text(exp.location, hints.place, (v) =>
                patchItem("experience", expIdx, { location: v })
              )}
            </div>
          )}
          {exp.bullets.length > 0 && (
            <ul className={`zeta-bullets ${exp.bullets.some(hasText) ? "" : "zeta-ghost"}`}>
              {exp.bullets.map((bullet, bIdx) => {
                const chg = findChange(bullet);
                return (
                  <li
                    key={bIdx}
                    data-node={`experience.${expIdx}.${bIdx}`}
                    className={`relative ${ghost(bullet)}`}
                  >
                    <Editable
                      value={bullet}
                      hint={hints.bullet}
                      isRtl={isRtl}
                      multiline
                      onCommit={(v) =>
                        patchItem("experience", expIdx, {
                          bullets: exp.bullets.map((b, i) => (i === bIdx ? v : b)),
                        })
                      }
                      onEnter={(before, after) => onSplitBullet(expIdx, bIdx, before, after)}
                      onBackspaceBlank={() => onRemoveBlankBullet(expIdx, bIdx)}
                    />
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
      doc.projects.map((proj, pIdx) => (
        <article key={pIdx} {...entryProps("projects", pIdx, "zeta-entry compact")}>
          <div className="zeta-entry-title">
            <strong className={ghost(proj.name)}>
              {text(proj.name, hints.project, (v) => patchItem("projects", pIdx, { name: v }))}
            </strong>
            {(hasText(proj.meta) || isOpen("projects", pIdx)) && (
              <>
                <span className={`zeta-dot ${ghost(proj.name, proj.meta)}`}>·</span>
                <span className={`zeta-meta ${ghost(proj.meta)}`}>
                  {text(proj.meta, hints.meta, (v) => patchItem("projects", pIdx, { meta: v }))}
                </span>
              </>
            )}
          </div>
          {(hasText(proj.description) || isOpen("projects", pIdx)) && (
            <p className={`zeta-desc ${ghost(proj.description)}`}>
              {text(
                proj.description,
                hints.description,
                (v) => patchItem("projects", pIdx, { description: v }),
                { multiline: true }
              )}
            </p>
          )}
        </article>
      )),
    education: () =>
      doc.education.map((edu, eIdx) => {
        const school = [edu.school, edu.location].filter(hasText).join(" — ");
        return (
          <article key={eIdx} {...entryProps("education", eIdx, "zeta-entry compact")}>
            <div className="zeta-entry-head">
              <div>
                <div className="zeta-entry-title">
                  <strong className={ghost(edu.degree)}>
                    {text(edu.degree, hints.degree, (v) =>
                      patchItem("education", eIdx, { degree: v })
                    )}
                  </strong>
                </div>
                <div className={`zeta-company ${ghost(school)}`}>
                  {text(school, hints.school, (v) => {
                    const [first, ...rest] = v.split("—");
                    patchItem("education", eIdx, {
                      school: first.trim(),
                      location: rest.join("—").trim(),
                    });
                  })}
                </div>
              </div>
              {period(edu.period, (v) => patchItem("education", eIdx, { period: v }))}
            </div>
            {(hasText(edu.details) || isOpen("education", eIdx)) && (
              <p className={`zeta-desc ${ghost(edu.details)}`}>
                {text(
                  edu.details,
                  hints.details,
                  (v) => patchItem("education", eIdx, { details: v }),
                  { multiline: true }
                )}
              </p>
            )}
          </article>
        );
      }),
    skills: () =>
      doc.skills.map((sk, sIdx) => {
        const patch = (change: Partial<typeof sk>) => patchItem("skills", sIdx, change);
        const group = text(sk.group, hints.group, (v) => patch({ group: v.replace(/:$/, "").trim() }));
        if (!layout.skillChips) {
          const items = sk.items.join(", ");
          return (
            <div key={sIdx} {...entryProps("skills", sIdx, "zeta-skill-row")}>
              <span className={`zeta-skill-grp ${ghost(sk.group)}`}>
                {group}
                <span className={ghost(items)}>:</span>
              </span>{" "}
              <span className={`zeta-skill-items ${ghost(items)}`} dir={items ? "ltr" : undefined}>
                <Editable
                  value={items}
                  hint={hints.skills}
                  isRtl={false}
                  onCommit={(v) => patch({ items: splitList(v, ",") })}
                />
              </span>
            </div>
          );
        }
        return (
          <div key={sIdx} {...entryProps("skills", sIdx, "zeta-skill-row")}>
            <div className={`zeta-skill-grp ${ghost(sk.group)}`}>{group}</div>
            <div className={`zeta-chips ${sk.items.some(hasText) ? "" : "zeta-ghost"}`}>
              {sk.items.map((item, iIdx) => (
                <span key={`${iIdx}-${item}`} className="zeta-chip" dir="auto">
                  {/* Clearing a chip removes it; typing a comma splits it into two. */}
                  <Editable
                    value={item}
                    hint={hints.skill}
                    isRtl={false}
                    onCommit={(v) =>
                      patch({
                        items: sk.items.flatMap((x, i) => (i === iIdx ? splitList(v, ",") : [x])),
                      })
                    }
                  />
                </span>
              ))}
              {(sk.items.length === 0 || isOpen("skills", sIdx)) && (
                <span key="new" className="zeta-chip zeta-ghost" dir="auto">
                  <Editable
                    value=""
                    hint={hints.skill}
                    isRtl={false}
                    onCommit={(v) => patch({ items: [...sk.items, ...splitList(v, ",")] })}
                  />
                </span>
              )}
            </div>
          </div>
        );
      }),
    certifications: () => lineList("certifications"),
    languages: () => lineList("languages"),
  };

  const isShown = (key: SectionKey) => {
    if (key === "contact") return contactEntries.length > 0;
    if (key === "summary") {
      return hasText(doc.summary) || isOpen("summary") || Boolean(doc.openBlanks?.includes("summary"));
    }
    return doc[key].length > 0;
  };

  const section = (key: SectionKey) => {
    if (!isShown(key)) return null;
    return (
      <section
        key={key}
        data-node={key}
        className={`zeta-section ${sectionHasContent(doc, key) ? "" : "zeta-ghost"}`}
      >
        <h2 className="zeta-h2">
          {layout.headingIcons && <Icon name={key} />}
          <span>{labels[key]}</span>
        </h2>
        <div className="zeta-body">{bodies[key]()}</div>
      </section>
    );
  };

  const mainColumn = (
    <>
      <header data-node="header" className="zeta-header">
        {layout.photo === "start" && photo}
        <div className="zeta-header-text">
          <div className={`zeta-name ${ghost(doc.basics.name)}`}>
            {text(doc.basics.name, hints.name, (v) => updateBasic("name", v), { field: "name" })}
          </div>
          {(hasText(doc.basics.headline) || basicsOpen) && (
            <div className={`zeta-headline ${ghost(doc.basics.headline)}`}>
              {text(doc.basics.headline, hints.headline, (v) => updateBasic("headline", v), {
                field: "headline",
              })}
            </div>
          )}
          {!twoColumns && contacts}
        </div>
        {layout.photo === "end" && photo}
      </header>
      {orderSections(layout.main, doc.sectionOrder).map(section)}
    </>
  );

  const byPointer = useRef(false);
  const selectFrom = (el: Element) => {
    const node = el.closest<HTMLElement>("[data-node]");
    onSelect(node?.dataset.node ? parsePath(node.dataset.node) : null);
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styleText }} />
      <main
        ref={sheetRef}
        id="zeta-resume-sheet"
        lang={doc.language}
        dir={doc.direction}
        // Selecting can open blank fields and shift the page, so with a mouse wait for the click
        // to finish. Keyboard focus selects at once.
        onPointerDownCapture={() => {
          byPointer.current = true;
        }}
        onPointerUpCapture={() => {
          byPointer.current = false;
        }}
        onPointerCancelCapture={() => {
          byPointer.current = false;
        }}
        onKeyDownCapture={() => {
          byPointer.current = false;
        }}
        onFocusCapture={(e) => {
          if (!byPointer.current) selectFrom(e.target);
        }}
        onClick={(e) => {
          const active = document.activeElement;
          const typing = active?.classList.contains("zeta-field") && e.currentTarget.contains(active);
          selectFrom(typing ? active! : (e.target as Element));
        }}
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
              {orderSections(layout.aside, doc.sectionOrder).map(section)}
            </aside>
          </div>
        ) : (
          mainColumn
        )}
      </main>
    </>
  );
}
