"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Camera, Minus, Plus, X } from "lucide-react";
import { Screen } from "@/components/Screen";
import {
  Button,
  Field,
  GrowingText,
  Group,
  Problem,
  Row,
  Segmented,
  TextField,
  useListText,
} from "@/components/ui";
import { screen, type Panel, type PanelSection } from "@/components/useNav";
import { useCv } from "@/components/useWorkspace";
import { entryHasContent, hasText, type ListKey } from "@/lib/edit-resume";
import { LANGUAGE_NAMES, UI_LANGUAGES } from "@/lib/i18n";
import { useT } from "@/lib/i18n/context";

type EntryKey = "experience" | "education" | "projects" | "skills";
type LineKey = "languages" | "certifications" | "links";

const isEntryKey = (key: string): key is EntryKey =>
  ["experience", "education", "projects", "skills"].includes(key);

const DETAILS = screen("details");

export function DetailsStep() {
  const cv = useCv();
  const { panel } = cv.nav;
  if (!panel || panel.section === "import") return <Overview />;
  const { section, index } = panel;
  if (section === "basics") return <BasicsScreen />;
  if (section === "summary") return <SummaryScreen />;
  if (!isEntryKey(section)) return <LinesScreen key={section} section={section} />;
  // An entry can be gone after "back", when it was deleted in the meantime.
  if (index === undefined || !cv.doc[section][index]) return <EntriesScreen section={section} />;
  return <EntryScreen section={section} index={index} />;
}

function Overview() {
  const t = useT();
  const cv = useCv();
  const { doc } = cv;

  const count = (key: ListKey | "links") => {
    if (key === "links") return doc.basics.links.filter(hasText).length;
    if (key === "skills") return doc.skills.flatMap((s) => s.items.filter(hasText)).length;
    return doc[key].filter((_, i) => entryHasContent(doc, key, i)).length;
  };
  const row = (section: Exclude<PanelSection, "import">) => {
    let value: string;
    if (section === "basics") {
      value = [doc.basics.name, doc.basics.headline].find(hasText) ?? t.details.empty;
    } else if (section === "summary") value = hasText(doc.summary) ? t.details.added : t.details.empty;
    else {
      const n = count(section);
      const optional = section === "projects" || section === "certifications" || section === "links";
      value = n ? t.details.counts[section](n) : optional ? "" : t.details.empty;
    }
    return (
      <Row
        key={section}
        label={t.details[section]}
        value={<bdi>{value}</bdi>}
        onClick={() => cv.openPanel({ section })}
      />
    );
  };

  return (
    <Screen
      title={t.details.title}
      intro={t.details.intro}
      actions={
        <>
          <PreviewButton />
          <Button className="flex-1" onClick={() => cv.go(screen("job"))}>
            {t.common.continue}
          </Button>
        </>
      }
    >
      <PhotoHolder />
      <Group title={t.details.aboutYou}>
        {row("basics")}
        {row("summary")}
      </Group>
      <Group title={t.details.background}>
        {row("experience")}
        {row("education")}
        {row("skills")}
        {row("languages")}
      </Group>
      <Group title={t.details.more}>
        {row("projects")}
        {row("certifications")}
        {row("links")}
      </Group>
      <section>
        <h2 className="mb-2 px-4 text-[15px] font-semibold">{t.details.cvLanguage}</h2>
        <Segmented
          label={t.details.cvLanguage}
          value={doc.language}
          options={UI_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          onChange={cv.setCvLanguage}
        />
        <p className="mt-2 px-4 text-[14px] leading-snug text-ink-2">{t.details.cvLanguageNote}</p>
      </section>
    </Screen>
  );
}

/** Phones have no room for the CV beside the form. */
export function PreviewButton() {
  const t = useT();
  const cv = useCv();
  return (
    <Button variant="gray" className="lg:hidden" onClick={() => cv.go({ ...cv.nav, preview: true })}>
      {t.header.preview}
    </Button>
  );
}

/** A form opened from the list. "Done" and the back link do the same: everything is saved already. */
function Form({
  title,
  intro,
  parent = DETAILS,
  parentLabel,
  children,
}: {
  title: string;
  intro?: string;
  parent?: typeof DETAILS;
  parentLabel?: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const cv = useCv();
  return (
    <Screen
      title={title}
      intro={intro}
      parent={parent}
      parentLabel={parentLabel ?? t.steps.details}
      actions={
        <>
          <PreviewButton />
          <Button className="flex-1" onClick={() => cv.back(parent)}>
            {t.common.done}
          </Button>
        </>
      }
    >
      {children}
    </Screen>
  );
}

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
 * still be added later.
 */
function PhotoHolder() {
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
      <Problem>{cv.problem}</Problem>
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

function BasicsScreen() {
  const t = useT();
  const cv = useCv();
  const { basics, direction: dir } = cv.doc;
  return (
    <Form title={t.details.basics}>
      <Group>
        <Field
          label={t.fields.name}
          value={basics.name}
          onChange={(name) => cv.patchBasics({ name })}
          autoComplete="name"
          dir={dir}
        />
        <Field
          label={t.fields.headline}
          value={basics.headline}
          onChange={(headline) => cv.patchBasics({ headline })}
          placeholder={t.examples.headline}
          dir={dir}
        />
      </Group>
      <Group>
        <Field
          label={t.fields.phone}
          type="tel"
          autoComplete="tel"
          value={basics.phone}
          onChange={(phone) => cv.patchBasics({ phone })}
          dir="ltr"
        />
        <Field
          label={t.fields.email}
          type="email"
          autoComplete="email"
          value={basics.email}
          onChange={(email) => cv.patchBasics({ email })}
          dir="ltr"
        />
        <Field
          label={t.fields.location}
          autoComplete="address-level2"
          value={basics.location}
          onChange={(location) => cv.patchBasics({ location })}
          dir={dir}
        />
      </Group>
    </Form>
  );
}

function SummaryScreen() {
  const t = useT();
  const cv = useCv();
  return (
    <Form title={t.details.summary} intro={t.details.help.summary}>
      <Group>
        <TextField
          label={t.details.summary}
          value={cv.doc.summary}
          onChange={(summary) => cv.patch({ summary })}
          minRows={5}
          dir={cv.doc.direction}
        />
      </Group>
    </Form>
  );
}

/** Languages, certificates and links: one short line each. */
function LinesScreen({ section }: { section: LineKey }) {
  const t = useT();
  const cv = useCv();
  const listRef = useRef<HTMLDivElement | null>(null);
  const items = section === "links" ? cv.doc.basics.links : cv.doc[section];
  const help = section === "certifications" ? undefined : t.details.help[section];
  const dir = section === "links" ? "ltr" : cv.doc.direction;

  const update = (next: string[]) =>
    section === "links" ? cv.patchBasics({ links: next }) : cv.patch({ [section]: next });
  const focusLast = useRef(false);
  const addLine = () => {
    const blank = items.findIndex((x) => !hasText(x));
    if (blank !== -1) {
      listRef.current?.querySelectorAll("input")[blank]?.focus();
      return;
    }
    focusLast.current = true;
    update([...items, ""]);
  };
  useEffect(() => {
    if (!focusLast.current) return;
    focusLast.current = false;
    [...(listRef.current?.querySelectorAll("input") ?? [])].at(-1)?.focus();
  }, [items.length]);

  return (
    <Form title={t.details[section]} intro={help}>
      <div ref={listRef}>
        <Group>
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-1 ps-4 pe-1.5">
              <input
                value={item}
                dir={dir}
                aria-label={t.details[section]}
                placeholder={
                  section === "languages"
                    ? t.examples.language
                    : section === "links"
                      ? t.examples.link
                      : undefined
                }
                onChange={(e) => update(items.map((x, j) => (j === i ? e.target.value : x)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) addLine();
                }}
                className="min-h-[52px] min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[#76767c] focus:shadow-[inset_0_-2px_0_var(--color-tint)]"
              />
              <RemoveButton
                onClick={() =>
                  section === "links" ? cv.removeLink(i) : cv.remove({ section, index: i })
                }
              />
            </div>
          ))}
          <AddRow label={t.details.add[section]} onClick={addLine} />
        </Group>
      </div>
    </Form>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      aria-label={t.details.remove}
      title={t.details.remove}
      onClick={onClick}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:text-danger"
    >
      <Minus className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Row
      label={label}
      tone="tint"
      chevron={false}
      leading={<Plus className="h-5 w-5 shrink-0 text-tint" aria-hidden="true" />}
      onClick={onClick}
    />
  );
}

/** What a list shows for one entry. */
function describe(doc: ReturnType<typeof useCv>["doc"], section: EntryKey, i: number) {
  switch (section) {
    case "experience": {
      const e = doc.experience[i];
      return { title: e.role || e.company, hint: [e.role && e.company, e.period] };
    }
    case "education": {
      const e = doc.education[i];
      return { title: e.degree || e.school, hint: [e.degree && e.school, e.period] };
    }
    case "projects": {
      const p = doc.projects[i];
      return { title: p.name || p.description, hint: [p.meta] };
    }
    case "skills": {
      const s = doc.skills[i];
      return { title: s.group || s.items.join(", "), hint: [s.group && s.items.join(", ")] };
    }
  }
}

function EntriesScreen({ section }: { section: EntryKey }) {
  const t = useT();
  const cv = useCv();
  const open = (panel: Panel) => cv.go(screen("details", panel));
  return (
    <Form title={t.details[section]} intro={section === "projects" ? undefined : t.details.help[section]}>
      <Group>
        {cv.doc[section].map((_, i) => {
          const { title, hint } = describe(cv.doc, section, i);
          const line = hint.filter(hasText).join(" · ");
          return (
            <Row
              key={i}
              label={<bdi>{hasText(title) ? title : t.details.newEntry[section]}</bdi>}
              hint={line && <bdi className="line-clamp-2">{line}</bdi>}
              onClick={() => open({ section, index: i })}
            />
          );
        })}
        <AddRow
          label={t.details.add[section]}
          onClick={() => open({ section, index: cv.add(section) })}
        />
      </Group>
    </Form>
  );
}

function EntryScreen({ section, index }: { section: EntryKey; index: number }) {
  const t = useT();
  const cv = useCv();
  const list = cv.doc[section];
  const others = list.some((_, i) => entryHasContent(cv.doc, section, i));
  const parent = others ? screen("details", { section }) : DETAILS;
  const { title } = describe(cv.doc, section, index);

  const move = (step: -1 | 1) => {
    if (cv.move({ section, index }, step)) cv.back(parent);
  };

  return (
    <Form
      title={hasText(title) && section !== "skills" ? title : t.details.newEntry[section]}
      parent={parent}
      parentLabel={others ? t.details[section] : t.steps.details}
    >
      {section === "experience" && <ExperienceFields index={index} />}
      {section === "education" && <EducationFields index={index} />}
      {section === "projects" && <ProjectFields index={index} />}
      {section === "skills" && <SkillFields index={index} />}
      <Group>
        {index > 0 && (
          <Row
            label={t.details.moveUp}
            chevron={false}
            leading={<ArrowUp className="h-5 w-5 shrink-0 text-ink-2" aria-hidden="true" />}
            onClick={() => move(-1)}
          />
        )}
        {index < list.length - 1 && (
          <Row
            label={t.details.moveDown}
            chevron={false}
            leading={<ArrowDown className="h-5 w-5 shrink-0 text-ink-2" aria-hidden="true" />}
            onClick={() => move(1)}
          />
        )}
        <Row
          label={t.common.delete}
          tone="danger"
          chevron={false}
          onClick={() => {
            cv.remove({ section, index });
            cv.back(list.length > 1 ? parent : DETAILS);
          }}
        />
      </Group>
    </Form>
  );
}

function ExperienceFields({ index }: { index: number }) {
  const t = useT();
  const cv = useCv();
  const job = cv.doc.experience[index];
  const dir = cv.doc.direction;
  const set = (change: Partial<typeof job>) => cv.patchItem("experience", index, change);
  return (
    <>
      <Group>
        <Field label={t.fields.role} value={job.role} onChange={(role) => set({ role })} dir={dir} />
        <Field
          label={t.fields.company}
          value={job.company}
          onChange={(company) => set({ company })}
          dir={dir}
        />
        <Field
          label={t.fields.place}
          value={job.location}
          onChange={(location) => set({ location })}
          dir={dir}
          optional
        />
        <Field
          label={t.fields.period}
          value={job.period}
          onChange={(period) => set({ period })}
          placeholder={t.examples.period}
          dir={dir}
        />
      </Group>
      <Duties index={index} />
    </>
  );
}

/** The lines under a job. Enter starts the next one, like a list in any text editor. */
function Duties({ index }: { index: number }) {
  const t = useT();
  const cv = useCv();
  const { bullets } = cv.doc.experience[index];
  const boxRef = useRef<HTMLDivElement | null>(null);
  const focus = (i: number, atStart = false) => {
    const el = boxRef.current?.querySelectorAll("textarea")[i];
    el?.focus();
    if (atStart) el?.setSelectionRange(0, 0);
  };
  const set = (i: number, value: string) =>
    cv.patchItem("experience", index, { bullets: bullets.map((b, j) => (j === i ? value : b)) });

  return (
    <div ref={boxRef}>
      <Group title={t.fields.duties} note={t.details.help.duties}>
        {bullets.map((bullet, i) => (
          <div key={i} className="flex items-start gap-1 ps-4 pe-1.5">
            <GrowingText
              value={bullet}
              dir={cv.doc.direction}
              aria-label={t.fields.duties}
              placeholder={t.examples.duty}
              className="min-w-0 flex-1 py-3.5 focus:shadow-[inset_0_-2px_0_var(--color-tint)]"
              onChange={(e) => set(i, e.target.value.replace(/\s*\n\s*/g, " "))}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                const el = e.currentTarget;
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!hasText(bullet)) return;
                  const before = bullet.slice(0, el.selectionStart);
                  focus(cv.splitDuty(index, i, before, bullet.slice(el.selectionEnd)), true);
                } else if (e.key === "Backspace" && !hasText(bullet) && i > 0) {
                  e.preventDefault();
                  cv.patchItem("experience", index, { bullets: bullets.filter((_, j) => j !== i) });
                  focus(i - 1);
                }
              }}
            />
            <div className="pt-1">
              <RemoveButton
                onClick={() => cv.remove({ section: "experience", index, bullet: i })}
              />
            </div>
          </div>
        ))}
        <AddRow label={t.fields.addDuty} onClick={() => focus(cv.addDuty(index))} />
      </Group>
    </div>
  );
}

function EducationFields({ index }: { index: number }) {
  const t = useT();
  const cv = useCv();
  const item = cv.doc.education[index];
  const dir = cv.doc.direction;
  const set = (change: Partial<typeof item>) => cv.patchItem("education", index, change);
  return (
    <Group>
      <Field
        label={t.fields.degree}
        value={item.degree}
        onChange={(degree) => set({ degree })}
        dir={dir}
      />
      <Field
        label={t.fields.school}
        value={item.school}
        onChange={(school) => set({ school })}
        dir={dir}
      />
      <Field
        label={t.fields.place}
        value={item.location}
        onChange={(location) => set({ location })}
        dir={dir}
        optional
      />
      <Field
        label={t.fields.period}
        value={item.period}
        onChange={(period) => set({ period })}
        placeholder={t.examples.studyPeriod}
        dir={dir}
      />
      <TextField
        label={t.fields.details}
        value={item.details}
        onChange={(details) => set({ details })}
        placeholder={t.examples.details}
        minRows={2}
        dir={dir}
        optional
      />
    </Group>
  );
}

function ProjectFields({ index }: { index: number }) {
  const t = useT();
  const cv = useCv();
  const item = cv.doc.projects[index];
  const dir = cv.doc.direction;
  const set = (change: Partial<typeof item>) => cv.patchItem("projects", index, change);
  return (
    <Group>
      <Field label={t.fields.project} value={item.name} onChange={(name) => set({ name })} dir={dir} />
      <Field
        label={t.fields.meta}
        value={item.meta}
        onChange={(meta) => set({ meta })}
        dir={dir}
        optional
      />
      <TextField
        label={t.fields.description}
        value={item.description}
        onChange={(description) => set({ description })}
        dir={dir}
      />
    </Group>
  );
}

function SkillFields({ index }: { index: number }) {
  const t = useT();
  const cv = useCv();
  const item = cv.doc.skills[index];
  const dir = cv.doc.direction;
  const [text, setText] = useListText(item.items, (items) => cv.patchItem("skills", index, { items }));
  return (
    <Group note={t.details.help.skills}>
      <TextField
        label={t.fields.skills}
        value={text}
        onChange={setText}
        placeholder={t.examples.skills}
        dir={dir}
      />
      <Field
        label={t.fields.group}
        value={item.group}
        onChange={(group) => cv.patchItem("skills", index, { group })}
        placeholder={t.examples.group}
        dir={dir}
        optional
      />
    </Group>
  );
}
