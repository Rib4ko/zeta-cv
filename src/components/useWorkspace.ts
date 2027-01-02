"use client";

import { flushSync } from "react-dom";
import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { TailorError, TailorResponse } from "@/app/api/tailor/route";
import {
  applyOverrides,
  binarySearchOnePageFit,
  varsAtScale,
  type LayoutOverrides,
  type LayoutVars,
} from "@/lib/autofit";
import {
  ImprovementSchema,
  lightImprovement,
  loadAutosave,
  newCvId,
  serializeAutosave,
  withoutPhoto,
  writeAutosave,
  type AutosaveResult,
  type AutosaveState,
} from "@/lib/autosave";
import { levelToUse, type ChangeLevel } from "@/lib/change-level";
import {
  addBullet,
  addEntry,
  blankResume,
  entryHasContent,
  hasText,
  isBlankResume,
  moveNode,
  pathKey,
  removeNode,
  splitBullet,
  type ListKey,
  type ResumePath,
} from "@/lib/edit-resume";
import { cvFromAnswers, cvLanguage, degreeOf, draftCv, formsFor, jobsBefore, needsAi, NO_ANSWERS, tickedJob, tickedLines, titleFor, type Answers, type Told } from "@/lib/answers";
import { useI18n } from "@/lib/i18n/context";
import { askState } from "@/lib/ats-score";
import type { WordedExperience } from "@/lib/llm/experience";
import { addAsk, addJob, putBack } from "@/lib/offer-edits";
import { MAX_IMPORT_TEXT, MIN_IMPORT_TEXT } from "@/lib/import-limits";
import { detectLanguage, getDirection } from "@/lib/language";
import {
  DEFAULT_PHOTO_CROP,
  fileKind,
  loadRawProfilePhoto,
  readCvFile,
  type CvFile,
  type PhotoCrop,
} from "@/lib/parse-input";
import {
  ResumeDocumentSchema,
  type ExperienceItem,
  type HiddenPart,
  type JobAsk,
  type JobOffer,
  type ResumeDocument,
  type ResumeLanguage,
  type TemplateId,
} from "@/lib/schema";
import { shareFile } from "@/lib/share";
import { deleteCv, loadCvs, saveCv, type SavedCv } from "@/lib/storage";
import { TEMPLATE_LAYOUTS } from "@/lib/templates";
import { slugifyFilename } from "@/lib/utils";
import { countStep } from "@/lib/visits";
import { ownText } from "@/lib/versions";
import { keepChecks, planWhole, withPerson, type WholeKind } from "@/lib/whole-cv";
import { EDIT_BAR_ID, pathAtDepth, pathDepth, type SheetSelection } from "./resume/SheetEditor";
import { useKarimChat, type WholeCv } from "./useKarimChat";
import { screen, useNav, type Nav, type Panel } from "./useNav";

/** The uncropped upload plus the crop chosen for it, so a photo can be re-cropped later. */
interface PhotoSource {
  raw: string;
  crop: PhotoCrop;
}

export type Busy = "opening" | "import" | "improve" | "experience" | "story" | "edit" | "export";

type CvAnswer = Extract<TailorResponse, { document: ResumeDocument }>;

const DEFAULT_OVERRIDES: LayoutOverrides = { fontScale: 1, density: 0.5, marginMm: 12 };
/** A first CV is short. Larger text fills its page and is easier to read. */
const FOR_SHORT: Partial<LayoutOverrides> = { fontScale: 1.16, density: 0.2 };
const AUTOSAVE_DELAY_MS = 600;
const FIT_DELAY_MS = 250;
/** Shorter texts than this don't say enough about their language. */
const MIN_DETECTABLE = 40;

/** Text typed on the résumé only counts once its field loses focus. */
function commitActiveField() {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.isContentEditable) {
    flushSync(() => active.blur());
  }
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(true);
  useLayoutEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/**
 * Where the CV is shown: beside the form, as a small page above it, as a strip that shows one part of
 * it, as wide as the phone, over the whole screen, or nowhere. Even then it stays laid out, because the one-page fit measures the real sheet.
 */
export type PreviewMode = "side" | "inline" | "strip" | "page" | "full" | "hidden";

/** The CV is shown where it helps: next to the form on computers, above the choices on phones. */
function previewMode(at: { isDesktop: boolean; nav: Nav; isBlank: boolean; guided: boolean }): PreviewMode {
  const { step, preview, panel } = at.nav;
  // Karim's questions fill in the CV, so it stands beside them. On phones it is one tap away.
  if (panel?.section === "ask") return at.isDesktop ? "side" : preview ? "full" : "hidden";
  // With everything taken away there is still a way back in the chat.
  const isChat = step === "done" && panel?.section === "chat";
  if (step === "done" && at.isBlank && !isChat) return "hidden";
  if (at.isDesktop) {
    return step === "details" || step === "design" || step === "done" ? "side" : "hidden";
  }
  if (preview) return "full";
  if (isChat) return "strip";
  if (step === "done" && at.guided) return "page";
  return step === "design" || step === "done" ? "inline" : "hidden";
}

/** `guided`: Karim asks for everything, and the finished CV is the centre of the app. */
export function useWorkspace(guided = false) {
  const { t, lang } = useI18n();
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const [cvId, setCvId] = useState("");
  const [doc, setDoc] = useState<ResumeDocument>(() => blankResume(lang));
  const [template, setTemplate] = useState<TemplateId>("classic");
  const [accent, setAccent] = useState<string | null>(null);
  const [pageMode, setPageMode] = useState<"single" | "multi">("single");
  const [overrides, setOverrides] = useState<LayoutOverrides>(DEFAULT_OVERRIDES);
  const [useManualLayout, setUseManualLayout] = useState(false);

  const [sourceText, setSourceText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jobLanguage, setJobLanguage] = useState<ResumeLanguage | null>(null);
  const [chosenLevel, setLevel] = useState<ChangeLevel | null>(null);
  const level = levelToUse(chosenLevel, jobDescription);
  const [improvement, setImprovement] = useState<AutosaveState["improvement"]>(null);
  const [answers, setAnswers] = useState<Answers>(NO_ANSWERS);
  const [offs, setOffs] = useState<string[]>([]);

  const [photoSource, setPhotoSource] = useState<PhotoSource | null>(null);
  /** Set while the crop window is open. Nothing changes on the résumé until it is applied. */
  const [cropTarget, setCropTarget] = useState<PhotoSource | null>(null);

  const [cvs, setCvs] = useState<SavedCv[]>([]);
  const [cvsOpen, setCvsOpen] = useState(false);

  const [vars, setVars] = useState<LayoutVars>(() => varsAtScale(0.65, "classic"));
  const [overflow, setOverflow] = useState(false);

  const [busy, setBusy] = useState<Busy | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /** False until the last session has been read, so an empty CV can never overwrite it. */
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<AutosaveResult | null>(null);
  const [selection, setSelection] = useState<SheetSelection | null>(null);
  /** Offered only while the résumé is exactly as the delete left it, so later edits are never lost. */
  const [undo, setUndo] = useState<{
    before: ResumeDocument;
    after: ResumeDocument;
    label: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  /** Versions made since the page was opened, so going back to one is instant. */
  const versionsRef = useRef(new Map<string, CvAnswer>());
  const savedJsonRef = useRef("");
  /** The CV as it was made from the answers, to see whether the user has touched it since. */
  const madeRef = useRef<ResumeDocument | null>(null);
  /** The last PDF, so downloading and sending the same CV makes it once. */
  const pdfRef = useRef<{ body: string; file: File } | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);

  const { nav, backwards, go, back, restore } = useNav(
    busy !== null,
    guided,
    useCallback(() => {
      commitActiveField();
      setSelection(null);
      setProblem(null);
      setNotice(null);
    }, [])
  );

  /** Follows the job post, because a French post wants a French CV. The user can overrule it. */
  const targetLanguage =
    jobLanguage ??
    (jobDescription.trim().length >= MIN_DETECTABLE ? detectLanguage(jobDescription) : doc.language);

  const snapshot = useMemo<AutosaveState>(
    () => ({
      cvId,
      step: nav.step,
      doc,
      template,
      accent,
      pageMode,
      overrides,
      useManualLayout,
      sourceText,
      jobDescription,
      jobLanguage,
      chosenLevel,
      improvement,
      answers,
      putOff: offs,
      photoSource,
    }),
    [
      cvId,
      nav.step,
      doc,
      template,
      accent,
      pageMode,
      overrides,
      useManualLayout,
      sourceText,
      jobDescription,
      jobLanguage,
      chosenLevel,
      improvement,
      answers,
      offs,
      photoSource,
    ]
  );
  const snapshotRef = useRef(snapshot);
  useLayoutEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  // ── Saving ────────────────────────────────────────────────────────────────

  useEffect(() => {
    const saved = loadAutosave(window.localStorage);
    if (saved) {
      setCvId(saved.cvId);
      setDoc(saved.doc);
      setTemplate(saved.template);
      setAccent(saved.accent);
      setPageMode(saved.pageMode);
      setOverrides(saved.overrides);
      setUseManualLayout(saved.useManualLayout);
      setSourceText(saved.sourceText);
      setJobDescription(saved.jobDescription);
      setJobLanguage(saved.jobLanguage);
      setLevel(saved.chosenLevel);
      setImprovement(saved.improvement);
      setAnswers(saved.answers);
      setOffs(saved.putOff);
      setPhotoSource(saved.photoSource);
      savedJsonRef.current = serializeAutosave(saved);
      if (!isBlankResume(saved.doc)) setSaveState("saved");
    } else {
      setCvId(newCvId());
    }
    // A reload keeps the open form, and a new visit returns to the last step.
    const open = window.history.state?.zeta;
    const last = saved?.step ?? "start";
    const home = guided && last !== "start" ? (isBlankResume(saved!.doc) ? "start" : "done") : last;
    restore(open?.step === last ? open : screen(home));
    setCvs(loadCvs(window.localStorage));
    setHydrated(true);
  }, [restore, guided]);

  const saveNow = useCallback(() => {
    const state = snapshotRef.current;
    const json = serializeAutosave(state);
    // Skipping unchanged work also stops an idle second tab from overwriting newer edits.
    if (json === savedJsonRef.current) return;
    const result = writeAutosave(window.localStorage, state);
    if (result !== "failed") savedJsonRef.current = json;
    setSaveState(result === "saved" && isBlankResume(state.doc) ? null : result);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(saveNow, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hydrated, snapshot, saveNow]);

  // Save at once when the page closes, including text still being typed on the résumé.
  // Phones may never report closing, only that the page was hidden.
  useEffect(() => {
    if (!hydrated) return;
    const commitAndSave = () => {
      commitActiveField();
      saveNow();
    };
    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      if (window.matchMedia("(pointer: coarse)").matches) commitAndSave();
      else saveNow();
    };
    window.addEventListener("pagehide", commitAndSave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", commitAndSave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hydrated, saveNow]);

  // ── One-page fit ──────────────────────────────────────────────────────────

  const isBlank = useMemo(() => isBlankResume(doc), [doc]);
  const mode = previewMode({ isDesktop, nav, isBlank, guided });
  /** While Karim asks, the CV as far as the answers go. */
  const isDraft = nav.panel?.section === "ask";
  const draft = useMemo(() => {
    if (!isDraft) return null;
    const made = draftCv(answers, cvLanguage(answers, lang));
    // Somebody who corrects an answer keeps their photo.
    return answers.madeInto === cvId ? { ...made, basics: { ...made.basics, photoDataUrl: doc.basics.photoDataUrl } } : made;
  }, [isDraft, answers, lang, cvId, doc.basics.photoDataUrl]);
  /**
   * What the CV on screen shows. Typing in a form comes first and the CV follows when the browser
   * has time. While editing on the CV itself, it has to be exact.
   */
  const deferredDoc = useDeferredValue(mode === "hidden" ? doc : (draft ?? doc));
  const shownDoc = selection ? doc : deferredDoc;

  /** Measures the real sheet, so it costs too much to run for every letter. */
  const runFit = useCallback((): LayoutVars | null => {
    const el = sheetRef.current;
    if (!el) return null;
    const manual = useManualLayout ? overrides : undefined;
    const fitWith = (layout?: Partial<LayoutOverrides>) =>
      pageMode === "multi"
        ? { vars: applyOverrides(varsAtScale(0.75, template), layout), overflow: false }
        : binarySearchOnePageFit(el, template, layout);
    const roomy = guided && !manual && pageMode === "single" ? fitWith(FOR_SHORT) : null;
    const fit = roomy && !roomy.overflow ? roomy : fitWith(manual);
    setVars(fit.vars);
    setOverflow(fit.overflow);
    return fit.vars;
  }, [template, pageMode, overrides, useManualLayout, guided]);

  const fittedRef = useRef<{ runFit: unknown; mode: unknown }>({ runFit: null, mode: null });
  useLayoutEffect(() => {
    if (mode === "hidden") return;
    const onlyTextChanged = fittedRef.current.runFit === runFit && fittedRef.current.mode === mode;
    fittedRef.current = { runFit, mode };
    let stale = false;
    const fitAll = () => {
      if (stale) return;
      runFit();
      // Text changes size when its font arrives.
      if (document.fonts?.status === "loading") {
        document.fonts.ready.then(() => !stale && runFit()).catch(() => {});
      }
    };
    const timer = onlyTextChanged && !selection ? window.setTimeout(fitAll, FIT_DELAY_MS) : 0;
    if (!timer) fitAll();
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
    // Selecting something on the CV does not change its size.
  }, [shownDoc, runFit, mode]);

  // ── Notices ───────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // ── Editing ───────────────────────────────────────────────────────────────

  const patch = (change: Partial<ResumeDocument>) => setDoc((prev) => ({ ...prev, ...change }));
  const patchBasics = (change: Partial<ResumeDocument["basics"]>) =>
    setDoc((prev) => ({ ...prev, basics: { ...prev.basics, ...change } }));

  /** Changes one entry of a list, such as one job. */
  const patchItem = <K extends "experience" | "projects" | "education" | "skills">(
    key: K,
    index: number,
    change: Partial<ResumeDocument[K][number]>
  ) =>
    setDoc((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === index ? { ...item, ...change } : item)),
    }));

  const setCvLanguage = (language: ResumeLanguage) =>
    patch({ language, direction: getDirection(language) });

  /** What they do not want to improve now stays away on this CV, and still shows on another. */
  const offKey = (key: string) => `${cvId}|${key}`;
  const isPutOff = (key: string) => offs.includes(offKey(key));
  const putOff = (key: string) => setOffs((prev) => [...prev.filter((x) => x !== offKey(key)), offKey(key)].slice(-100));
  const bringBack = (keys: string[]) => setOffs((prev) => prev.filter((x) => !keys.map(offKey).includes(x)));

  /** Applies an edit to the latest résumé, including text that was still being typed. */
  const editDoc = (edit: (doc: ResumeDocument) => { doc: ResumeDocument; path: ResumePath | null } | null) => {
    commitActiveField();
    const before = snapshotRef.current.doc;
    const result = edit(before);
    if (!result) return null;
    flushSync(() => setDoc(result.doc));
    return { before, after: result.doc, path: result.path };
  };

  const remove = (path: ResumePath) => {
    const done = editDoc((d) => ({ doc: removeNode(d, path), path: null }));
    if (done) setUndo({ before: done.before, after: done.after, label: t.details.deleted });
  };

  const removeLink = (index: number) => {
    const done = editDoc((d) => ({
      doc: { ...d, basics: { ...d.basics, links: d.basics.links.filter((_, i) => i !== index) } },
      path: null,
    }));
    if (done) setUndo({ before: done.before, after: done.after, label: t.details.deleted });
  };

  const move = (path: ResumePath, step: -1 | 1) =>
    editDoc((d) => moveNode(d, path, step, TEMPLATE_LAYOUTS[template]));

  /** Adds an entry, or finds the one that is still blank, and returns its place. */
  const add = (key: ListKey): number => editDoc((d) => addEntry(d, key))?.path?.index ?? 0;

  const addDuty = (index: number, at?: number) =>
    editDoc((d) => addBullet(d, index, at))?.path?.bullet ?? 0;

  const splitDuty = (index: number, bullet: number, before: string, after: string) =>
    editDoc((d) => splitBullet(d, index, bullet, before, after))?.path?.bullet ?? 0;

  /** Opens a part of Details. An empty list goes straight to its first entry. */
  const openPanel = (panel: Panel) => {
    const { section, index } = panel;
    const hasEntryScreen =
      section === "experience" ||
      section === "education" ||
      section === "projects" ||
      section === "skills";
    if (hasEntryScreen && index === undefined) {
      const isEmpty = !snapshotRef.current.doc[section].some((_, i) =>
        entryHasContent(snapshotRef.current.doc, section, i)
      );
      if (isEmpty) {
        go(screen("details", { section, index: add(section) }));
        return;
      }
    }
    go(screen("details", panel));
  };

  // ── Editing on the CV itself (computers) ──────────────────────────────────

  const selectPath = useCallback(
    (path: ResumePath | null) => setSelection(path && { path, depth: pathDepth(path) }),
    []
  );

  // Clicking away from the CV and its edit buttons ends the selection. Commit first: hiding the
  // blank fields would otherwise throw away what was just typed in one of them.
  useEffect(() => {
    if (!selection) return;
    const deselect = () => {
      commitActiveField();
      setSelection(null);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!target.closest("[data-sheet-tools], #zeta-resume-sheet")) deselect();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") deselect();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [selection]);

  /** Edits, then selects the result and puts the cursor in it. */
  const editOnSheet = (
    edit: Parameters<typeof editDoc>[0],
    { depth, atEnd = false, focus = true }: { depth?: number; atEnd?: boolean; focus?: boolean } = {}
  ) => {
    const done = editDoc(edit);
    if (!done?.path) return done;
    const { path } = done;
    flushSync(() => setSelection({ path, depth: depth ?? pathDepth(path) }));
    if (!focus) return done;
    const el = sheetRef.current?.querySelector<HTMLElement>(
      `[data-node="${pathKey(path)}"] .zeta-field`
    );
    el?.focus({ preventScroll: true });
    if (el && atEnd) {
      window.getSelection()?.selectAllChildren(el);
      window.getSelection()?.collapseToEnd();
    }
    el?.scrollIntoView({ block: "center" });
    return done;
  };

  const sheet = {
    addEntry: (key: ListKey, index?: number) => editOnSheet((d) => addEntry(d, key, index)),
    addBullet: (index: number, at?: number) => editOnSheet((d) => addBullet(d, index, at)),
    splitBullet: (index: number, bullet: number, before: string, after: string) => {
      if (before || after) editOnSheet((d) => splitBullet(d, index, bullet, before, after));
    },
    removeBlankBullet: (index: number, bullet: number) => {
      if (bullet === 0) return;
      const path: ResumePath = { section: "experience", index, bullet: bullet - 1 };
      editOnSheet(
        (d) => ({ doc: removeNode(d, { section: "experience", index, bullet }), path }),
        { atEnd: true }
      );
    },
    move: (step: -1 | 1) => {
      if (!selection) return;
      const { path, depth } = selection;
      const barTop = () => document.getElementById(EDIT_BAR_ID)?.getBoundingClientRect().top ?? 0;
      const from = barTop();
      const done = editOnSheet(
        (d) => {
          const moved = moveNode(d, pathAtDepth(path, depth), step, TEMPLATE_LAYOUTS[template]);
          return moved && { doc: moved.doc, path: { ...path, ...moved.path } };
        },
        { depth, focus: false }
      );
      // Keep the button under the pointer, so an item can be moved several places in a row.
      if (done) paneRef.current?.scrollBy(0, barTop() - from);
    },
    remove: () => {
      if (!selection) return;
      const target = pathAtDepth(selection.path, selection.depth);
      setSelection(null);
      remove(target);
    },
  };

  // ── Photo ─────────────────────────────────────────────────────────────────

  const choosePhoto = async (file: File) => {
    setProblem(null);
    try {
      setCropTarget({ raw: await loadRawProfilePhoto(file), crop: DEFAULT_PHOTO_CROP });
    } catch {
      setProblem(t.photo.failed);
    }
  };

  const adjustPhoto = () => {
    const { photoDataUrl } = snapshotRef.current.doc.basics;
    if (!photoDataUrl) return;
    // My CVs keeps only the cropped photo, so a CV opened from there is re-cropped from that.
    setCropTarget(photoSource ?? { raw: photoDataUrl, crop: DEFAULT_PHOTO_CROP });
  };

  const savePhoto = (cropped: string, crop: PhotoCrop) => {
    if (cropTarget) setPhotoSource({ raw: cropTarget.raw, crop });
    patchBasics({ photoDataUrl: cropped });
    setCropTarget(null);
  };

  const removePhoto = () => {
    const done = editDoc((d) => ({
      doc: { ...d, basics: { ...d.basics, photoDataUrl: undefined } },
      path: null,
    }));
    if (done) setUndo({ before: done.before, after: done.after, label: t.details.deleted });
    setPhotoSource(null);
  };

  const closeCrop = useCallback(() => setCropTarget(null), []);

  // ── My CVs ────────────────────────────────────────────────────────────────

  /** Puts the open CV away in My CVs. False when there is no room, and then it must stay open. */
  const shelve = (): boolean => {
    commitActiveField();
    const s = snapshotRef.current;
    if (isBlankResume(s.doc)) return true;
    const ok = saveCv(window.localStorage, {
      id: s.cvId,
      updatedAt: new Date().toISOString(),
      template: s.template,
      accent: s.accent,
      pageMode: s.pageMode,
      sourceText: s.sourceText,
      jobDescription: s.jobDescription,
      chosenLevel: s.chosenLevel,
      doc: s.doc,
      improvement: lightImprovement(s.improvement),
    });
    setCvs(loadCvs(window.localStorage));
    if (!ok) setProblem(t.cvs.full);
    return ok;
  };

  /** Replaces the open CV. The old one is in My CVs first, so nothing is ever overwritten. */
  const replaceCv = (next: ResumeDocument, id = newCvId()): boolean => {
    if (!shelve()) return false;
    setCvId(id);
    setDoc(next);
    setImprovement(null);
    setLevel(null);
    setJobLanguage(null);
    setUndo(null);
    return true;
  };

  /** Where somebody lands with a whole CV. */
  const whole = screen(guided ? "done" : "details");

  const startBlank = () => {
    const current = snapshotRef.current.doc;
    if (isBlankResume(current)) {
      setCvLanguage(lang);
    } else {
      if (!replaceCv(blankResume(lang, current.basics.photoDataUrl))) return;
      setSourceText("");
      setJobDescription("");
    }
    go(screen("details"));
  };

  const openCv = (cv: SavedCv) => {
    setProblem(null);
    const parsed = ResumeDocumentSchema.safeParse(cv.doc);
    if (!parsed.success) {
      setProblem(t.cvs.broken);
      return;
    }
    if (!replaceCv(parsed.data, cv.id)) return;
    setTemplate(cv.template);
    setAccent(cv.accent ?? null);
    setPageMode(cv.pageMode);
    setImprovement(ImprovementSchema.safeParse(cv.improvement).data ?? null);
    setSourceText(cv.sourceText);
    setJobDescription(cv.jobDescription);
    setLevel(cv.chosenLevel ?? null);
    setPhotoSource(null);
    setCvsOpen(false);
    go(whole);
  };

  /**
   * Keeps this version in My CVs and carries on with a copy. The copy has the user's own text, because
   * an adapted CV leaves out what the last employer did not need, and the next one may.
   */
  const copyForAnotherJob = () => {
    commitActiveField();
    const { doc: now, improvement: last } = snapshotRef.current;
    if (!replaceCv(last ? ownText(last, now) : now)) return;
    setJobDescription("");
    setCvsOpen(false);
    go(screen("job"));
    setNotice(t.done.copied);
  };

  const removeCv = (id: string) => {
    deleteCv(window.localStorage, id);
    setCvs(loadCvs(window.localStorage));
    if (id !== snapshotRef.current.cvId) return;
    setCvId(newCvId());
    setDoc(blankResume(lang));
    setPhotoSource(null);
    setSourceText("");
    setJobDescription("");
    setJobLanguage(null);
    setLevel(null);
    setImprovement(null);
    setUndo(null);
    go(screen("start"));
  };

  // ── AI ────────────────────────────────────────────────────────────────────

  const cancel = () => abortRef.current?.abort();

  /** The AI's answer, or null when it failed (the reason is on screen) or was cancelled. */
  const ask = async <T extends TailorResponse = CvAnswer>(
    task: "import" | "improve" | "experience" | "story" | "edit",
    body: object,
    messages: Partial<Record<TailorError, string>> = {}
  ): Promise<T | null> => {
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(task);
    setProblem(null);
    setNotice(null);
    const say = (error: TailorError | "offline") =>
      setProblem(
        { ...t.errors, invalid: t.errors.tooShort, ...messages }[error]
      );
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, uiLanguage: lang, ...body }),
        signal: controller.signal,
      });
      const data: TailorResponse | null = await res.json().catch(() => null);
      if (data && !("error" in data)) return data as T;
      // The host's own request limit answers in its own words, not in ours.
      if (data && "error" in data) say(data.error);
      else say(res.status === 429 ? "busy" : "failed");
    } catch {
      // No answer at all. The browser can still say it is online, so that is not worth asking.
      if (!controller.signal.aborted) say("offline");
    } finally {
      setBusy(null);
    }
    return null;
  };

  const importCv = async (text: string, files: CvFile["files"] = []) => {
    const isLong = text.trim().length >= MIN_IMPORT_TEXT;
    if (!isLong && !files.length) {
      setProblem(t.errors.tooShort);
      return;
    }
    const answer = await ask<CvAnswer>(
      "import",
      { sourceText: text.slice(0, MAX_IMPORT_TEXT), language: detectLanguage(text), files },
      // Trying again helps less here than pasting the text, which other AI services can read too.
      isLong ? {} : { busy: t.errors.fileBusy, usedUp: t.errors.fileBusy, failed: t.errors.fileRead, invalid: t.errors.fileRead }
    );
    if (!answer) return;
    const { photoDataUrl } = snapshotRef.current.doc.basics;
    const next = {
      ...answer.document,
      basics: { ...answer.document.basics, photoDataUrl },
    };
    if (!replaceCv(next)) return;
    setJobDescription("");
    go(whole);
    setNotice(t.import.success);
    countStep("cv-added");
  };

  const importFile = async (file: File) => {
    setProblem(null);
    if (!fileKind(file)) {
      setProblem(t.errors.fileType);
      return;
    }
    setBusy("opening");
    let cv: CvFile | null = null;
    try {
      cv = await readCvFile(file);
      if (!cv.text && !cv.files.length) setProblem(t.errors.fileEmpty);
    } catch {
      setProblem(t.errors.fileRead);
    }
    setBusy(null);
    if (!cv || (!cv.text && !cv.files.length)) return;
    setSourceText(cv.text);
    await importCv(cv.text, cv.files);
  };

  const answer = (change: Partial<Answers>) => setAnswers((prev) => ({ ...prev, ...change, changed: true }));
  const forgetAnswers = () => setAnswers(NO_ANSWERS);

  /** Makes a CV from what somebody told Karim. Without the AI, their own words stand on it. */
  const makeFromAnswers = async (withAi = true) => {
    const { answers: a, doc: now, cvId: id } = snapshotRef.current;
    const isTheirs = a.madeInto === id && !isBlankResume(now);
    if (isTheirs && !a.changed) {
      go(whole);
      return;
    }
    const language = cvLanguage(a, lang);
    let told: Told | null = null;
    if (withAi && needsAi(a)) {
      const typed = a.trade === "other";
      const reply = await ask<Extract<TailorResponse, { told: Told }>>("story", {
        wanted: typed ? a.otherJob : titleFor(a, language),
        typed,
        // A form chosen for a job they no longer want says nothing about the one they typed.
        gender: a.form === null || (typed && !formsFor(a, language).length) ? "" : a.form ? "feminine" : "masculine",
        worked: a.worked === "yes",
        story: a.story,
        ticked: tickedLines(a, language),
        tickedJob: tickedJob(a, language),
        earlier: jobsBefore(a, language).map(({ title, lines, story }) => ({ job: title, ticked: lines, story })),
        level: degreeOf(a.level, language),
        studies: a.studies,
        language,
      });
      if (!reply) return;
      told = reply.told;
    }
    const made = cvFromAnswers(a, language, told);
    // Somebody who corrects an answer keeps their photo. A new CV may be for somebody else.
    if (isTheirs) made.basics.photoDataUrl = now.basics.photoDataUrl;
    const untouched = isTheirs && madeRef.current === now;
    const nextId = untouched ? id : newCvId();
    if (untouched) setDoc(made);
    else if (!replaceCv(made, nextId)) return;
    if (!isTheirs) setPhotoSource(null);
    setSourceText("");
    setJobDescription("");
    madeRef.current = made;
    setAnswers({ ...a, madeInto: nextId, changed: false });
    go(whole);
    countStep("cv-written");
  };

  /** What came of `before`, to go back to and to start the next version from. */
  const improvementFrom = (
    answer: CvAnswer,
    { before, after, last, level, post }: { before: ResumeDocument; after: ResumeDocument; last: AutosaveState["improvement"]; level: ChangeLevel; post: string }
  ): NonNullable<AutosaveState["improvement"]> => {
    // The same job post always asks for the same things, so the score moves only when the CV does.
    const known = last?.offer && last.post === post && last.after.language === after.language ? last.offer : null;
    const offer = answer.offer?.asks.length ? answer.offer : null;
    return {
      before,
      after,
      missing: answer.missing,
      level,
      hidden: answer.hidden ?? [],
      offer: known ? { ...(offer ?? known), title: known.title, asks: known.asks, fits: [...new Set([...known.fits, ...(offer?.fits ?? [])])] } : offer,
      post,
    };
  };

  /** Always starts from the user's own text, so trying several versions never piles up changes. */
  const improve = async (wanted: ChangeLevel = level) => {
    commitActiveField();
    const { doc: now, improvement: last } = snapshotRef.current;
    const before = last ? ownText(last, now) : now;
    const body = {
      doc: { ...withoutPhoto(before), aiChanges: [] },
      jobDescription,
      language: targetLanguage,
      level: wanted,
    };
    const key = JSON.stringify(body);
    const made = versionsRef.current.get(key);
    const answer = made ?? (await ask<CvAnswer>("improve", body));
    if (!answer) return;
    if (!made) countStep("cv-improved");
    versionsRef.current.set(key, answer);
    const { photoDataUrl } = now.basics;
    const after = { ...answer.document, basics: { ...answer.document.basics, photoDataUrl } };
    setLevel(wanted);
    setDoc(after);
    setImprovement(improvementFrom(answer, { before, after, last, level: wanted, post: jobDescription }));
    setUndo(null);
    window.scrollTo(0, 0);
  };

  /** Karim writes the whole CV again, makes it shorter or puts it in another language. */
  const changeWhole = async (kind: WholeKind, to?: ResumeLanguage): Promise<WholeCv | null> => {
    const { doc: now, improvement: last } = snapshotRef.current;
    const plan = planWhole(kind, to, now, last);
    if ("ready" in plan) return { doc: plan.ready, improvement: null };
    const answer = await ask<CvAnswer>("improve", plan.body, { invalid: t.errors.failed });
    if (!answer) return null;
    const after = withPerson(answer.document, now);
    // Fewer words are still the same version of the CV, with the same score.
    if (kind === "shorter") return { doc: { ...after, aiChanges: keepChecks(after.aiChanges, now.aiChanges) }, improvement: last };
    return { doc: after, improvement: improvementFrom(answer, { before: plan.base, after, last, level: plan.level, post: plan.post }) };
  };

  const chat = useKarimChat({
    cvId,
    doc,
    latest: () => {
      commitActiveField();
      return snapshotRef.current.doc;
    },
    setDoc: (next, version) => {
      flushSync(() => {
        setDoc(next);
        if (version !== undefined) setImprovement(version);
      });
      setUndo(null);
    },
    improvement: () => snapshotRef.current.improvement,
    change: changeWhole,
    ask: (body) =>
      ask<Extract<TailorResponse, { edit: unknown }>>("edit", body, {
        limit: t.guided.chat.limit,
        usedUp: t.guided.chat.rest,
        invalid: t.errors.failed,
      }),
    onLost: () => setProblem(t.errors.failed),
  });

  /** Something from the job post that the user says is true. */
  const addFromPost = (ask: Pick<JobAsk, "cv" | "kind">) => {
    const done = editDoc((d) => ({ doc: addAsk(d, { job: ask.cv, must: false, met: false, ...ask }), path: null }));
    if (done) setUndo({ before: done.before, after: done.after, label: t.job.added(ask.cv) });
  };

  const showAgain = (part: HiddenPart) => {
    const done = editDoc((d) => ({ doc: putBack(d, part), path: null }));
    if (!done) return;
    // Also in the AI's version, or putting it back would count as the user rewriting that job.
    setImprovement(
      (last) => last && { ...last, after: putBack(last.after, part), hidden: last.hidden.filter((h) => h !== part) }
    );
    setUndo(null);
  };

  const wordExperience = async (text: string): Promise<WordedExperience | null> => {
    const { doc: now, improvement: last } = snapshotRef.current;
    const answer = await ask<Extract<TailorResponse, { experience: WordedExperience }>>("experience", {
      text,
      doc: { ...withoutPhoto(now), aiChanges: [] },
      jobDescription: last?.post ?? jobDescription,
      wanted: (last?.offer?.asks ?? []).filter((a) => a.kind === "task" && askState(now, a) !== "shown").map((a) => a.cv),
      trade: last?.offer?.sector ?? "",
      language: now.language,
    });
    return answer?.experience ?? null;
  };

  /** Adds a job the user has checked, or its lines to a job that is on the CV already. */
  const addExperience = (
    job: Omit<ExperienceItem, "id">,
    { to, summary, fits }: { to?: string; summary?: string; fits?: boolean }
  ) => {
    let id = to;
    const done = editDoc((d) => {
      const next = to
        ? {
            ...d,
            experience: d.experience.map((e) =>
              e.id === to ? { ...e, bullets: [...e.bullets.filter(hasText), ...job.bullets.filter(hasText)] } : e
            ),
          }
        : addJob(d, { ...job, bullets: job.bullets.filter(hasText) });
      if ("id" in next) id = next.id;
      const added: ResumeDocument = "id" in next ? next.doc : next;
      return { doc: summary ? { ...added, summary } : added, path: null };
    });
    if (!done) return;
    setImprovement((last) => {
      const offer: JobOffer | null = last?.offer ?? null;
      if (!last || !offer || !id || !fits) return last;
      return { ...last, offer: { ...offer, fits: [...offer.fits, id] } };
    });
    setUndo({ before: done.before, after: done.after, label: t.experience.added });
    countStep("experience-added");
  };

  const undoImprovement = () => {
    if (!improvement) return;
    const after = snapshotRef.current.doc;
    // Saves leave the photo out of the earlier version.
    const before = {
      ...improvement.before,
      basics: { ...improvement.before.basics, photoDataUrl: after.basics.photoDataUrl },
    };
    setDoc(before);
    setImprovement(null);
    // Edits made since then go too, so this can itself be taken back.
    setUndo({ before: after, after: before, label: t.job.undone });
  };

  const approveCheck = (revised: string) =>
    setDoc((prev) => ({
      ...prev,
      aiChanges: prev.aiChanges.map((c) =>
        c.revised === revised ? { ...c, ungroundedClaim: false } : c
      ),
    }));

  // ── PDF ───────────────────────────────────────────────────────────────────

  /** The CV as a PDF, or null when that failed and the user has been told what happens instead. */
  const makePdf = async (): Promise<File | null> => {
    commitActiveField();
    const fitted = runFit() ?? vars;
    const { doc: now } = snapshotRef.current;
    const body = JSON.stringify({ doc: now, template, accent, vars: fitted });
    if (pdfRef.current?.body === body) return pdfRef.current.file;
    setBusy("export");
    setProblem(null);
    setNotice(null);
    const print = () => {
      setNotice(t.done.print);
      window.setTimeout(() => window.print(), 600);
      return null;
    };
    try {
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (res.status === 501) return print();
      if (!res.ok) {
        setProblem(t.done.failed);
        return null;
      }
      const name = `${slugifyFilename(now.basics.name)}-${now.language}.pdf`;
      const file = new File([await res.blob()], name, { type: "application/pdf" });
      pdfRef.current = { body, file };
      return file;
    } catch {
      return print();
    } finally {
      setBusy(null);
    }
  };

  const exportPdf = async () => {
    const file = await makePdf();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNotice(t.done.downloaded);
    countStep("cv-downloaded");
  };

  const sharePdf = async () => {
    const file = await makePdf();
    if (!file) return;
    const result = await shareFile(file);
    if (result === "done") countStep("cv-sent");
    if (result === "tap-again") setNotice(t.done.sendAgain);
    if (result === "failed") setProblem(t.done.sendFailed);
  };

  return {
    guided,
    isDesktop,
    hydrated,
    nav,
    backwards,
    go,
    back,
    openPanel,

    cvId,
    doc,
    shownDoc,
    draft,
    previewMode: mode,
    setDoc,
    isBlank,
    patch,
    patchBasics,
    patchItem,
    setCvLanguage,
    remove,
    removeLink,
    move,
    add,
    addDuty,
    splitDuty,
    undo: undo && undo.after === doc ? undo : null,
    setUndo,

    sheet,
    sheetRef,
    paneRef,
    selection,
    setSelection,
    selectPath,
    vars,
    overflow,

    template,
    setTemplate,
    accent,
    setAccent,
    pageMode,
    setPageMode,
    overrides,
    setOverrides,
    useManualLayout,
    setUseManualLayout,

    photoSource,
    cropTarget,
    choosePhoto,
    adjustPhoto,
    savePhoto,
    removePhoto,
    closeCrop,

    sourceText,
    setSourceText,
    importCv,
    importFile,
    startBlank,

    answers,
    answer,
    forgetAnswers,
    makeFromAnswers,

    jobDescription,
    setJobDescription,
    targetLanguage,
    setJobLanguage,
    level,
    setLevel,
    improvement,
    improve,
    undoImprovement,
    addFromPost,
    showAgain,
    wordExperience,
    addExperience,
    chat,
    approveCheck,
    isPutOff,
    putOff,
    bringBack,

    cvs,
    cvsOpen,
    setCvsOpen,
    openCv,
    copyForAnotherJob,
    removeCv,

    busy,
    cancel,
    problem,
    setProblem,
    notice,
    setNotice,
    saveState,
    exportPdf,
    sharePdf,
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useCv(): Workspace {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useCv needs a WorkspaceContext.");
  return value;
}
