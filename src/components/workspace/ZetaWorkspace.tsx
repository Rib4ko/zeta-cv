"use client";

import { flushSync } from "react-dom";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FilePlus2,
  FileText,
  ImagePlus,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  SAMPLE_RESUMES,
  type ResumeDocument,
  type ResumeLanguage,
  type TemplateId,
} from "@/lib/schema";
import { detectLanguage, getDirection, SECTION_LABELS } from "@/lib/language";
import { describeEmbellishmentLevel } from "@/lib/llm/prompts";
import {
  applyOverrides,
  binarySearchOnePageFit,
  varsAtScale,
  type LayoutOverrides,
  type LayoutVars,
} from "@/lib/autofit";
import {
  DEFAULT_PHOTO_CROP,
  extractTextFromFile,
  loadRawProfilePhoto,
  type PhotoCrop,
} from "@/lib/parse-input";
import {
  computeVoteStats,
  deleteDraft,
  loadDrafts,
  loadVotes,
  recordVote,
  saveDraft,
  type ProviderVote,
  type SavedDraft,
} from "@/lib/storage";
import {
  clearAutosave,
  isUntouchedSample,
  loadAutosave,
  serializeAutosave,
  writeAutosave,
  type AutosaveResult,
  type AutosaveState,
} from "@/lib/autosave";
import {
  addBullet,
  addEntry,
  blankResume,
  hasText,
  isBlankResume,
  moveNode,
  pathKey,
  removeNode,
  splitBullet,
  type ListKey,
  type ResumePath,
} from "@/lib/edit-resume";
import { slugifyFilename } from "@/lib/utils";
import { resolveTheme, TEMPLATE_LAYOUTS } from "@/lib/templates";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import { PhotoCropModal } from "@/components/workspace/PhotoCropModal";
import {
  AddRow,
  EDIT_BAR_ID,
  EditBar,
  pathAtDepth,
  pathDepth,
  type SheetSelection,
  type SingleField,
} from "@/components/workspace/SheetEditor";
import { TemplatePicker } from "@/components/workspace/TemplatePicker";

/** The uncropped upload plus the crop chosen for it, so a photo can be re-cropped later. */
interface PhotoSource {
  raw: string;
  crop: PhotoCrop;
}

interface CandidateResult {
  provider: "gemini" | "groq";
  model: string;
  ok: boolean;
  document?: ResumeDocument;
  latencyMs: number;
  error?: string;
  rateLimited?: boolean;
  ats?: { score: number; matched: string[]; missing: string[] };
  flaggedClaims?: number;
}

const DEFAULT_OVERRIDES: LayoutOverrides = {
  fontScale: 1,
  density: 0.5,
  marginMm: 12,
};

const INITIAL_STATE: AutosaveState = {
  doc: SAMPLE_RESUMES.en,
  template: "classic",
  accent: null,
  languageOverride: "auto",
  pageMode: "single",
  sourceText: "",
  jobDescription: "",
  embellishmentLevel: 2,
  aiMode: "compare",
  overrides: DEFAULT_OVERRIDES,
  useManualLayout: false,
  photoSource: null,
  candidates: [],
  activeProvider: null,
  votedProvider: null,
};
const INITIAL_JSON = serializeAutosave(INITIAL_STATE);
const AUTOSAVE_DELAY_MS = 600;

/** Text typed on the résumé only counts once its field loses focus. */
function commitActiveField() {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.isContentEditable) {
    flushSync(() => active.blur());
  }
}

export function ZetaWorkspace() {
  const [template, setTemplate] = useState<TemplateId>("classic");
  const [accent, setAccent] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [languageOverride, setLanguageOverride] = useState<"auto" | ResumeLanguage>("auto");
  const [pageMode, setPageMode] = useState<"single" | "multi">("single");
  const [showChanges, setShowChanges] = useState(false);

  const [sourceText, setSourceText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoSource, setPhotoSource] = useState<PhotoSource | null>(null);
  /** Set while the crop window is open. Nothing changes on the résumé until it is applied. */
  const [cropTarget, setCropTarget] = useState<PhotoSource | null>(null);
  const [embellishmentLevel, setEmbellishmentLevel] = useState(2);
  const [aiMode, setAiMode] = useState<"compare" | "auto">("compare");

  const [doc, setDoc] = useState<ResumeDocument>(SAMPLE_RESUMES.en);
  const [vars, setVars] = useState<LayoutVars>(() => varsAtScale(0.65, "classic"));
  const [overrides, setOverrides] = useState<LayoutOverrides>(DEFAULT_OVERRIDES);
  const [useManualLayout, setUseManualLayout] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [fitMeta, setFitMeta] = useState<{ fillPct: number; overflow: boolean }>({
    fillPct: 92,
    overflow: false,
  });

  const [candidates, setCandidates] = useState<CandidateResult[]>([]);
  const [activeProvider, setActiveProvider] = useState<"gemini" | "groq" | null>(null);
  const [votedProvider, setVotedProvider] = useState<"gemini" | "groq" | null>(null);
  const [votes, setVotes] = useState<ProviderVote[]>([]);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [draftsOpen, setDraftsOpen] = useState(false);

  const [isParsing, setIsParsing] = useState(false);
  const [isTailoring, setIsTailoring] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    kind: "info" | "warn" | "error" | "ok";
    text: string;
  } | null>(null);

  const [zoomMode, setZoomMode] = useState<"fit" | "100">("fit");
  const [previewScale, setPreviewScale] = useState(0.75);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  // Both phone tabs share the page scroll, so start each one from its top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mobileTab]);

  /** False until the last session has been read, so the sample can never overwrite it. */
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<AutosaveResult | null>(null);
  const snapshotRef = useRef<AutosaveState>(INITIAL_STATE);
  const savedJsonRef = useRef(INITIAL_JSON);
  const appliedLangRef = useRef<ResumeLanguage>("en");

  const [selection, setSelection] = useState<SheetSelection | null>(null);
  /** Offered only while the résumé is exactly as the delete left it, so later edits are never lost. */
  const [undo, setUndo] = useState<{
    before: ResumeDocument;
    after: ResumeDocument;
    label: string;
  } | null>(null);

  const sheetRef = useRef<HTMLElement | null>(null);
  const sheetFrameRef = useRef<HTMLDivElement | null>(null);
  const undoRef = useRef<HTMLButtonElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const previewPaneRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const detectedLang = useMemo(
    () => detectLanguage(jobDescription || sourceText),
    [jobDescription, sourceText]
  );
  const effectiveLang = languageOverride === "auto" ? detectedLang : languageOverride;
  const embInfo = useMemo(
    () => describeEmbellishmentLevel(embellishmentLevel),
    [embellishmentLevel]
  );
  const voteStats = useMemo(() => computeVoteStats(votes), [votes]);

  const applyState = useCallback((s: AutosaveState) => {
    setTemplate(s.template);
    setAccent(s.accent);
    setLanguageOverride(s.languageOverride);
    setPageMode(s.pageMode);
    setSourceText(s.sourceText);
    setJobDescription(s.jobDescription);
    setEmbellishmentLevel(s.embellishmentLevel);
    setAiMode(s.aiMode);
    setOverrides(s.overrides);
    setUseManualLayout(s.useManualLayout);
    setPhotoSource(s.photoSource);
    setPhotoDataUrl(s.doc.basics.photoDataUrl);
    setCandidates(s.candidates);
    setActiveProvider(s.activeProvider);
    setVotedProvider(s.votedProvider);
    setDoc(s.doc);
    // The restored résumé already has its language, so this is not a language switch.
    appliedLangRef.current =
      s.languageOverride === "auto"
        ? detectLanguage(s.jobDescription || s.sourceText)
        : s.languageOverride;
  }, []);

  // Restore the last session, saved drafts & vote ledger from localStorage
  useEffect(() => {
    const saved = loadAutosave(window.localStorage);
    if (saved) {
      applyState(saved);
      savedJsonRef.current = serializeAutosave(saved);
      setSaveState("saved");
    }
    setDrafts(loadDrafts());
    setVotes(loadVotes());
    setHydrated(true);
  }, [applyState]);

  const snapshot = useMemo<AutosaveState>(
    () => ({
      doc,
      template,
      accent,
      languageOverride,
      pageMode,
      sourceText,
      jobDescription,
      embellishmentLevel,
      aiMode,
      overrides,
      useManualLayout,
      photoSource,
      candidates,
      activeProvider,
      votedProvider,
    }),
    [
      doc,
      template,
      accent,
      languageOverride,
      pageMode,
      sourceText,
      jobDescription,
      embellishmentLevel,
      aiMode,
      overrides,
      useManualLayout,
      photoSource,
      candidates,
      activeProvider,
      votedProvider,
    ]
  );

  useLayoutEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const saveNow = useCallback(() => {
    const json = serializeAutosave(snapshotRef.current);
    // Skipping unchanged work also stops an idle second tab from overwriting newer edits.
    if (json === savedJsonRef.current) return;
    if (json === INITIAL_JSON) {
      clearAutosave(window.localStorage);
      savedJsonRef.current = json;
      setSaveState(null);
      return;
    }
    const result = writeAutosave(window.localStorage, snapshotRef.current);
    if (result !== "failed") savedJsonRef.current = json;
    setSaveState(result);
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

  // Close the layout menu on Escape or a click elsewhere
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [pickerOpen]);

  // Show the sample in the chosen language until it is edited. After that, keep the user's text.
  useEffect(() => {
    if (appliedLangRef.current === effectiveLang) return;
    appliedLangRef.current = effectiveLang;
    setDoc((prev) => {
      if (isUntouchedSample(prev)) {
        const sample = SAMPLE_RESUMES[effectiveLang];
        return {
          ...sample,
          basics: { ...sample.basics, photoDataUrl: prev.basics.photoDataUrl },
        };
      }
      return { ...prev, language: effectiveLang, direction: getDirection(effectiveLang) };
    });
  }, [effectiveLang]);

  // Sync uploaded photo into live resume
  useEffect(() => {
    setDoc((prev) =>
      prev.basics.photoDataUrl === photoDataUrl
        ? prev
        : { ...prev, basics: { ...prev.basics, photoDataUrl } }
    );
  }, [photoDataUrl]);

  // Responsive viewport scaling for the A4 sheet
  useEffect(() => {
    const updateScale = () => {
      if (zoomMode === "100") {
        setPreviewScale(1);
        return;
      }
      const pane = previewPaneRef.current;
      if (!pane) return;
      const availableW = Math.max(320, pane.clientWidth - 48);
      const a4PxW = (210 * 96) / 25.4;
      setPreviewScale(Math.min(1.05, Math.max(0.42, availableW / a4PxW)));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (previewPaneRef.current) ro.observe(previewPaneRef.current);
    return () => ro.disconnect();
  }, [zoomMode]);

  // Run 1-page binary-search auto-fit whenever content, template, mode, or overrides change
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const runFit = () => {
      if (pageMode === "multi") {
        const base = varsAtScale(0.75, template);
        const applied = useManualLayout ? applyOverrides(base, overrides) : base;
        setVars(applied);
        setFitMeta({ fillPct: 100, overflow: false });
        return;
      }
      const ov = useManualLayout ? overrides : undefined;
      const res = binarySearchOnePageFit(el, template, ov);
      setVars(res.vars);
      setFitMeta({ fillPct: res.fillPct, overflow: res.overflow });
    };

    runFit();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(runFit).catch(() => {});
    }
  }, [doc, template, pageMode, overrides, useManualLayout]);

  const handleResumeFile = useCallback(async (file: File) => {
    setIsParsing(true);
    setStatusMessage(null);
    try {
      const text = await extractTextFromFile(file);
      if (!text) {
        setStatusMessage({ kind: "warn", text: `No readable text found in ${file.name}.` });
      } else {
        setSourceText(text);
        setStatusMessage({ kind: "ok", text: `Loaded ${file.name} (${text.length.toLocaleString()} chars).` });
      }
    } catch (err) {
      setStatusMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not read file.",
      });
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handlePhotoFile = useCallback(async (file: File) => {
    try {
      const raw = await loadRawProfilePhoto(file);
      setCropTarget({ raw, crop: DEFAULT_PHOTO_CROP });
    } catch (err) {
      setStatusMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not process photo.",
      });
    }
  }, []);

  const handleEditPhoto = () => {
    if (!photoDataUrl) return;
    // Drafts keep only the cropped photo, so a loaded draft is re-cropped from that.
    setCropTarget(photoSource ?? { raw: photoDataUrl, crop: DEFAULT_PHOTO_CROP });
  };

  const handleRemovePhoto = () => {
    setPhotoDataUrl(undefined);
    setPhotoSource(null);
  };

  const closeCrop = useCallback(() => setCropTarget(null), []);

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

  /** Applies an edit to the latest résumé, including text that was still being typed. */
  const editDoc = (
    edit: (doc: ResumeDocument) => { doc: ResumeDocument; path: ResumePath | null } | null,
    depth?: number
  ) => {
    commitActiveField();
    const before = snapshotRef.current.doc;
    const result = edit(before);
    if (!result) return null;
    flushSync(() => {
      setDoc(result.doc);
      setSelection(
        result.path && { path: result.path, depth: depth ?? pathDepth(result.path) }
      );
    });
    return { before, after: result.doc, path: result.path };
  };

  const focusOnSheet = (selector: string, atEnd = false) => {
    const el = sheetRef.current?.querySelector<HTMLElement>(selector);
    if (!el) return;
    el.focus({ preventScroll: true });
    if (atEnd) window.getSelection()?.selectAllChildren(el);
    if (atEnd) window.getSelection()?.collapseToEnd();
    el.scrollIntoView({ block: "center" });
  };

  const focusPath = (path: ResumePath | null | undefined, atEnd = false) => {
    if (path) focusOnSheet(`[data-node="${pathKey(path)}"] .zeta-field`, atEnd);
  };

  const handleAddEntry = (key: ListKey, index?: number) =>
    focusPath(editDoc((d) => addEntry(d, key, index))?.path);

  const handleAddBullet = (index: number, at?: number) =>
    focusPath(editDoc((d) => addBullet(d, index, at))?.path);

  const handleSplitBullet = (index: number, bullet: number, before: string, after: string) => {
    if (!before && !after) return;
    focusPath(editDoc((d) => splitBullet(d, index, bullet, before, after))?.path);
  };

  const handleRemoveBlankBullet = (index: number, bullet: number) => {
    if (bullet === 0) return;
    const path: ResumePath = { section: "experience", index, bullet: bullet - 1 };
    editDoc((d) => ({ doc: removeNode(d, { section: "experience", index, bullet }), path }));
    focusPath(path, true);
  };

  const handleAddField = (field: SingleField) => {
    const section = field === "summary" ? "summary" : "header";
    editDoc((d) => {
      const { links } = d.basics;
      const needsLink = field === "link" && links.every(hasText);
      return {
        doc: needsLink ? { ...d, basics: { ...d.basics, links: [...links, ""] } } : d,
        path: { section },
      };
    });
    const links = snapshotRef.current.doc.basics.links;
    const name =
      field === "city"
        ? "location"
        : field === "link"
          ? `link-${links.findIndex((l) => !hasText(l))}`
          : field;
    focusOnSheet(`[data-field="${name}"]`);
  };

  const handleMove = (step: -1 | 1) => {
    if (!selection) return;
    const { path, depth } = selection;
    const barTop = () => document.getElementById(EDIT_BAR_ID)?.getBoundingClientRect().top ?? 0;
    const from = barTop();
    const done = editDoc((d) => {
      const moved = moveNode(d, pathAtDepth(path, depth), step, TEMPLATE_LAYOUTS[template]);
      return moved && { doc: moved.doc, path: { ...path, ...moved.path } };
    }, depth);
    // Keep the button under the pointer, so an item can be moved several places in a row.
    if (done) window.scrollBy(0, barTop() - from);
  };

  const handleRemove = () => {
    if (!selection) return;
    const target = pathAtDepth(selection.path, selection.depth);
    const done = editDoc((d) => ({ doc: removeNode(d, target), path: null }));
    if (!done) return;
    const label = ["Section", "Entry", "Bullet"][selection.depth - 1];
    flushSync(() => setUndo({ before: done.before, after: done.after, label: `${label} deleted` }));
    undoRef.current?.focus({ preventScroll: true });
  };

  /**
   * Shows an AI version with the photo and section order the user has now. The AI knows neither.
   */
  const showDocument = (next: ResumeDocument) =>
    setDoc((prev) => ({
      ...next,
      basics: { ...next.basics, photoDataUrl: prev.basics.photoDataUrl },
      sectionOrder: prev.sectionOrder,
    }));

  const handleTailor = async () => {
    if (sourceText.trim().length < 10) {
      setStatusMessage({
        kind: "warn",
        text: "Upload a resume or paste your background notes first.",
      });
      return;
    }
    setIsTailoring(true);
    setStatusMessage(null);
    setVotedProvider(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceText,
          jobDescription,
          languageOverride,
          embellishmentLevel,
          mode: aiMode,
          photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstErr =
          data.candidates?.find((c: CandidateResult) => c.error)?.error ?? data.error ?? "Tailoring failed.";
        setStatusMessage({ kind: "error", text: firstErr });
        return;
      }

      const list: CandidateResult[] = data.candidates ?? [];
      setCandidates(list);

      const firstOk = list.find((c) => c.ok && c.document);
      if (firstOk?.document) {
        showDocument(firstOk.document);
        setActiveProvider(firstOk.provider);
        setMobileTab("preview");
      }
      if (data.fallbackUsed) {
        setStatusMessage({
          kind: "warn",
          text: `Gemini unavailable — automatically used Groq fallback.`,
        });
      } else {
        const okCount = list.filter((c) => c.ok).length;
        setStatusMessage({
          kind: "ok",
          text:
            okCount === 2
              ? `Ready in ${SECTION_LABELS[data.targetLanguage as ResumeLanguage].name}. Compare Gemini & Groq and vote.`
              : `Tailored in ${SECTION_LABELS[data.targetLanguage as ResumeLanguage].name} via ${firstOk?.provider === "groq" ? "Groq" : "Gemini"}.`,
        });
      }
    } catch (err) {
      setStatusMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error during tailoring.",
      });
    } finally {
      setIsTailoring(false);
    }
  };

  const handleSelectCandidate = (provider: "gemini" | "groq") => {
    const found = candidates.find((c) => c.provider === provider && c.ok && c.document);
    if (!found?.document) return;
    setActiveProvider(provider);
    showDocument(found.document);
  };

  const handleVote = (winner: "gemini" | "groq") => {
    const g = candidates.find((c) => c.provider === "gemini");
    const q = candidates.find((c) => c.provider === "groq");
    const next = recordVote({
      winner,
      language: doc.language,
      embellishmentLevel,
      geminiAts: g?.ats?.score,
      groqAts: q?.ats?.score,
    });
    setVotes(next);
    setVotedProvider(winner);
    handleSelectCandidate(winner);
  };

  const handleExportPdf = async () => {
    if (isBlankResume(doc)) {
      setStatusMessage({ kind: "warn", text: "Your CV is still empty. Fill in a few fields first." });
      setMobileTab("edit");
      return;
    }
    setIsExporting(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc, template, accent, vars }),
      });

      if (res.status === 501) {
        setStatusMessage({
          kind: "info",
          text: "Server Chromium unavailable — opening browser print dialog (Save as PDF).",
        });
        window.print();
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Export failed." }));
        setStatusMessage({ kind: "error", text: err.error || "PDF export failed." });
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugifyFilename(doc.basics.name)}-${doc.language}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage({
        kind: "ok",
        text: `Exported ${a.download} (${Math.round(blob.size / 1024)} KB).`,
      });
    } catch {
      window.print();
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveDraft = () => {
    const draft: SavedDraft = {
      id: `draft-${Date.now()}`,
      title: `${doc.basics.name || "Untitled"} (${doc.language.toUpperCase()})`,
      updatedAt: new Date().toLocaleDateString(),
      template,
      accent,
      pageMode,
      sourceText,
      jobDescription,
      embellishmentLevel,
      doc,
    };
    setDrafts(saveDraft(draft));
    setStatusMessage({ kind: "ok", text: "Saved to local browser storage." });
  };

  const handleLoadDraft = (d: SavedDraft) => {
    setTemplate(d.template);
    setAccent(d.accent ?? null);
    setPageMode(d.pageMode);
    setSourceText(d.sourceText);
    setJobDescription(d.jobDescription);
    setEmbellishmentLevel(d.embellishmentLevel);
    setDoc(d.doc);
    setPhotoDataUrl(d.doc.basics.photoDataUrl);
    setPhotoSource(null);
    setDraftsOpen(false);
  };

  const handleStartBlank = () => {
    commitActiveField();
    const before = snapshotRef.current.doc;
    if (!isUntouchedSample(before) && !isBlankResume(before)) {
      const ok = window.confirm(
        "Start from blank? This empties the CV. Your photo, pasted text and saved drafts are kept."
      );
      if (!ok) return;
    }
    const after = blankResume(effectiveLang, photoDataUrl);
    flushSync(() => {
      setDoc(after);
      setActiveProvider(null);
      setSelection(null);
      setMobileTab("preview");
      setUndo({ before, after, label: "Blank CV started" });
    });
    focusOnSheet('[data-field="name"]');
  };

  const handleStartOver = () => {
    const ok = window.confirm(
      "Start over? This clears your text, photo and CV edits. Saved drafts are kept."
    );
    if (!ok) return;
    applyState(INITIAL_STATE);
    setCropTarget(null);
    setStatusMessage(null);
    clearAutosave(window.localStorage);
    savedJsonRef.current = INITIAL_JSON;
    setSaveState(null);
  };

  const activeCandidate = candidates.find((c) => c.provider === activeProvider);
  const flaggedCount = doc.aiChanges.filter((c) => c.ungroundedClaim).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F2F7] text-[#1C1C1E]">
      {/* Quiet iOS top chrome */}
      <header className="zeta-no-print sticky top-0 z-30 border-b border-[#E5E5EA] bg-[#FFFFFF]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#1C1C1E]">
              Zeta CV
            </span>
            <button
              type="button"
              onClick={() => setDraftsOpen((v) => !v)}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#F8F8FA] px-2.5 py-1 text-[12px] font-medium text-[#3A3A3C] transition-colors hover:bg-[#EFEFF4] sm:inline-flex"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#6E6E73]" strokeWidth={1.6} />
              Drafts{drafts.length > 0 ? ` (${drafts.length})` : ""}
            </button>
            {saveState && (
              <>
                <button
                  type="button"
                  onClick={handleStartOver}
                  disabled={isTailoring}
                  aria-label="Start over"
                  title="Start over"
                  className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[12px] font-medium text-[#6E6E73] transition-colors hover:bg-[#EFEFF4] hover:text-[#1C1C1E] disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="hidden xl:inline">Start over</span>
                </button>
                <span
                  role="status"
                  title="Your work is kept in this browser, on this device."
                  className={`text-[12px] ${saveState === "saved" ? "text-[#6E6E73]" : "text-amber-700"}`}
                >
                  {saveState === "saved"
                    ? "Saved"
                    : saveState === "failed"
                      ? "Not saved"
                      : "Saved, no photo"}
                </span>
              </>
            )}
          </div>

          {/* Center segmented controls (desktop) */}
          <div className="hidden items-center gap-2 lg:flex">
            <div ref={pickerRef} className="relative">
              <button
                type="button"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5E5EA] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1C1C1E] hover:bg-[#F8F8FA]"
              >
                Layout: {TEMPLATE_LAYOUTS[template].label}
                <ChevronDown className="h-3.5 w-3.5 text-[#6E6E73]" />
              </button>
              {pickerOpen && (
                <div className="absolute left-0 top-full z-40 mt-2 w-[460px] rounded-2xl border border-[#E5E5EA] bg-white p-3 shadow-[0_12px_36px_rgba(0,0,0,0.14)]">
                  <TemplatePicker
                    template={template}
                    accent={accent}
                    onTemplate={setTemplate}
                    onAccent={setAccent}
                  />
                </div>
              )}
            </div>

            <div className="flex rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
              {(
                [
                  ["auto", "Auto"],
                  ["en", "EN"],
                  ["fr", "FR"],
                  ["ar", "AR"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setLanguageOverride(val)}
                  className={`rounded-[8px] px-2.5 py-1 transition-colors ${
                    languageOverride === val
                      ? "bg-white text-[#007AFF] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                      : "text-[#6E6E73] hover:text-[#1C1C1E]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
              <button
                type="button"
                onClick={() => setPageMode("single")}
                className={`rounded-[8px] px-2.5 py-1 transition-colors ${
                  pageMode === "single"
                    ? "bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#6E6E73] hover:text-[#1C1C1E]"
                }`}
              >
                1 Page
              </button>
              <button
                type="button"
                onClick={() => setPageMode("multi")}
                className={`rounded-[8px] px-2.5 py-1 transition-colors ${
                  pageMode === "multi"
                    ? "bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#6E6E73] hover:text-[#1C1C1E]"
                }`}
              >
                Multi
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowChanges((v) => !v)}
              className={`hidden items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors sm:inline-flex ${
                showChanges
                  ? "border-[#007AFF]/30 bg-[#EAF3FF] text-[#007AFF]"
                  : "border-[#E5E5EA] bg-white text-[#3A3A3C] hover:bg-[#F8F8FA]"
              }`}
            >
              Changes
              {flaggedCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-700 tabular-nums">
                  {flaggedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#007AFF] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0066D6] disabled:opacity-60"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
              Export PDF
            </button>
          </div>
        </div>

        {/* Mobile view toggle */}
        <div className="flex border-t border-[#E5E5EA] bg-white px-4 py-1.5 lg:hidden">
          <div className="flex w-full rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
            <button
              type="button"
              onClick={() => setMobileTab("edit")}
              className={`flex-1 rounded-[8px] py-1 ${
                mobileTab === "edit" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
              }`}
            >
              Inputs
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("preview")}
              className={`flex-1 rounded-[8px] py-1 ${
                mobileTab === "preview" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
              }`}
            >
              A4 Preview
            </button>
          </div>
        </div>
      </header>

      {/* Drafts drawer */}
      {draftsOpen && (
        <div className="zeta-no-print fixed left-4 top-16 z-40 w-80 rounded-2xl border border-[#E5E5EA] bg-white p-3 shadow-[0_12px_36px_rgba(0,0,0,0.1)]">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[13px] font-semibold text-[#1C1C1E]">Saved Drafts</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="rounded-lg bg-[#EAF3FF] px-2 py-1 text-[11px] font-medium text-[#007AFF] hover:bg-[#D8EBFF]"
              >
                Save Current
              </button>
              <button
                type="button"
                onClick={() => setDraftsOpen(false)}
                className="rounded-md p-1 text-[#6E6E73] hover:bg-[#F2F2F7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {drafts.length === 0 ? (
            <p className="px-1 py-4 text-center text-[12px] text-[#6E6E73]">
              No saved drafts yet. Everything stays locally in your browser.
            </p>
          ) : (
            <div className="soft-scroll max-h-64 space-y-1 overflow-y-auto">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl px-2 py-2 hover:bg-[#F2F2F7]"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadDraft(d)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-[13px] font-medium text-[#1C1C1E]">{d.title}</div>
                    <div className="text-[11px] text-[#6E6E73]">
                      {d.template} · {d.updatedAt}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrafts(deleteDraft(d.id))}
                    className="ml-2 rounded-md p-1 text-[#8E8E93] hover:text-red-600"
                    aria-label="Delete draft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {cropTarget && (
        <PhotoCropModal
          rawDataUrl={cropTarget.raw}
          initialCrop={cropTarget.crop}
          round={resolveTheme(template).photoRadius === "50%"}
          onSave={(cropped, crop) => {
            setPhotoDataUrl(cropped);
            setPhotoSource({ raw: cropTarget.raw, crop });
            setCropTarget(null);
          }}
          onCancel={closeCrop}
        />
      )}

      {undo && undo.after === doc && (
        <div
          role="status"
          data-sheet-tools
          className="zeta-no-print fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-[#1C1C1E] py-1.5 pl-4 pr-1.5 text-[13px] text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
        >
          <span className="me-2 whitespace-nowrap">{undo.label}</span>
          <button
            ref={undoRef}
            type="button"
            onClick={() => {
              setDoc(undo.before);
              setUndo(null);
            }}
            className="rounded-lg px-3 py-2 font-semibold text-[#6CB4FF] hover:bg-white/10"
          >
            Undo
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setUndo(null)}
            className="rounded-lg p-2 text-[#C7C7CC] hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main split workspace */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 lg:grid-cols-[400px_1fr]">
        {/* Left grouped inspector */}
        <aside
          className={`zeta-no-print soft-scroll space-y-4 overflow-y-auto p-4 lg:max-h-[calc(100vh-56px)] lg:border-r lg:border-[#E5E5EA] ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Card 1: Background input */}
          <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#1C1C1E]">Your Background</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#F8F8FA] px-2 py-1 text-[11px] font-medium text-[#3A3A3C] hover:bg-[#EFEFF4]"
                >
                  <ImagePlus className="h-3 w-3 text-[#6E6E73]" strokeWidth={1.6} />
                  {photoDataUrl ? "Change photo" : "Photo"}
                </button>
                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="rounded-lg p-1 text-[#8E8E93] hover:bg-[#F2F2F7] hover:text-[#1C1C1E]"
                    title="Remove photo"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePhotoFile(f);
                  e.target.value = "";
                }}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleResumeFile(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mb-2.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-3 text-[12px] transition-colors ${
                dragActive
                  ? "border-[#007AFF] bg-[#EAF3FF] text-[#007AFF]"
                  : "border-[#D1D1D6] bg-[#FAFAFC] text-[#6E6E73] hover:border-[#AEAEB2] hover:bg-[#F2F2F7]"
              }`}
            >
              {isParsing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{isParsing ? "Extracting text…" : "Drop PDF, DOCX, or TXT resume"}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleResumeFile(f);
                  e.target.value = "";
                }}
              />
            </div>

            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              rows={5}
              placeholder="Or paste your current resume, experience bullets, projects, and skills…"
              className="w-full resize-none rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] p-3 text-[13px] leading-relaxed text-[#1C1C1E] placeholder-[#8E8E93] outline-none transition-colors focus:border-[#007AFF] focus:bg-white"
            />

            <button
              type="button"
              onClick={handleStartBlank}
              disabled={isTailoring}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white px-3 py-2.5 text-[13px] font-medium text-[#0066D6] transition-colors hover:bg-[#EAF3FF] disabled:opacity-60"
            >
              <FilePlus2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              No CV yet? Start from blank
            </button>

            {photoDataUrl && (
              <div className="mt-2.5 flex items-center gap-2.5 rounded-xl bg-[#F8F8FA] p-2">
                <img
                  src={photoDataUrl}
                  alt="Profile preview"
                  className="h-9 w-9 rounded-lg object-cover ring-1 ring-black/5"
                />
                <span className="flex-1 text-[12px] text-[#6E6E73]">
                  Photo added. It works with every layout and is optional.
                </span>
                <button
                  type="button"
                  onClick={handleEditPhoto}
                  className="shrink-0 rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#3A3A3C] hover:bg-[#EFEFF4]"
                >
                  Edit crop
                </button>
              </div>
            )}
          </section>

          {/* Card 2: Target Job Description */}
          <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#1C1C1E]">Target Job Description</h2>
              <span className="rounded-full bg-[#EAF3FF] px-2 py-0.5 text-[11px] font-medium text-[#007AFF]">
                {languageOverride === "auto"
                  ? `Auto: ${SECTION_LABELS[detectedLang].name}`
                  : SECTION_LABELS[effectiveLang].name}
              </span>
            </div>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={5}
              placeholder="Paste the job posting in English, French, or Arabic. Zeta CV matches its language automatically."
              className="w-full resize-none rounded-xl border border-[#E5E5EA] bg-[#FAFAFC] p-3 text-[13px] leading-relaxed text-[#1C1C1E] placeholder-[#8E8E93] outline-none transition-colors focus:border-[#007AFF] focus:bg-white"
            />
          </section>

          {/* Card 3: Embellishment & AI Action */}
          <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#1C1C1E]">Embellishment</h2>
              <span className="text-[13px] font-semibold text-[#007AFF] tabular-nums">
                {embellishmentLevel} / 10 · {embInfo.label}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={embellishmentLevel}
              onChange={(e) => setEmbellishmentLevel(Number(e.target.value))}
              className="ios-slider my-2"
            />
            <div className="flex justify-between text-[11px] text-[#8E8E93]">
              <span>0 Strict</span>
              <span>5 Balanced</span>
              <span>10 Creative</span>
            </div>
            <p className="mt-2.5 text-[12px] leading-relaxed text-[#6E6E73]">
              {embellishmentLevel === 0
                ? "Strictly faithful to your uploaded background. Any ungrounded number is flagged for review."
                : embellishmentLevel >= 7
                  ? "Expands responsibilities and impact strongly to match demanding requirements. Verify claims before interviewing."
                  : "Reframes bullets with stronger verbs and target keywords while keeping your core career timeline intact."}
            </p>

            {/* Compare vs Auto selector */}
            <div className="mt-3 flex rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
              <button
                type="button"
                onClick={() => setAiMode("compare")}
                className={`flex-1 rounded-[8px] py-1.5 transition-colors ${
                  aiMode === "compare"
                    ? "bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#6E6E73]"
                }`}
              >
                Compare Gemini & Groq
              </button>
              <button
                type="button"
                onClick={() => setAiMode("auto")}
                className={`flex-1 rounded-[8px] py-1.5 transition-colors ${
                  aiMode === "auto"
                    ? "bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#6E6E73]"
                }`}
              >
                Auto (Fallback)
              </button>
            </div>

            <button
              type="button"
              onClick={handleTailor}
              disabled={isTailoring}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#0066D6] disabled:opacity-60"
            >
              {isTailoring ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Tailoring resume…
                </>
              ) : (
                "Tailor Resume"
              )}
            </button>

            {statusMessage && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-[12px] ${
                  statusMessage.kind === "error"
                    ? "bg-red-50 text-red-700"
                    : statusMessage.kind === "warn"
                      ? "bg-amber-50 text-amber-800"
                      : statusMessage.kind === "ok"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-[#F2F2F7] text-[#3A3A3C]"
                }`}
              >
                {statusMessage.kind === "ok" ? (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}
          </section>

          {/* Card 4: Gemini vs Groq Comparison & Vote */}
          {(candidates.length > 0 || voteStats.total > 0) && (
            <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[#1C1C1E]">Provider Comparison</h2>
                {voteStats.total > 0 && (
                  <span className="text-[11px] font-medium text-[#6E6E73] tabular-nums">
                    Votes · Gemini {voteStats.gemini} / Groq {voteStats.groq}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {candidates.map((c) => {
                  const isActive = activeProvider === c.provider;
                  const isVoted = votedProvider === c.provider;
                  return (
                    <div
                      key={c.provider}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        isActive
                          ? "border-[#007AFF] bg-[#EAF3FF]/50"
                          : "border-[#E5E5EA] bg-[#FAFAFC]"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!c.ok}
                        onClick={() => handleSelectCandidate(c.provider)}
                        className="w-full text-left disabled:opacity-50"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-semibold capitalize text-[#1C1C1E]">
                            {c.provider}
                          </span>
                          {c.ok && c.ats && (
                            <span className="text-[11px] font-semibold text-[#007AFF] tabular-nums">
                              {c.ats.score}% ATS
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#6E6E73]">
                          {c.ok ? `${(c.latencyMs / 1000).toFixed(1)}s · ${c.model}` : "Unavailable"}
                        </div>
                      </button>

                      {c.ok ? (
                        <button
                          type="button"
                          onClick={() => handleVote(c.provider)}
                          className={`mt-2 w-full rounded-lg py-1 text-[11px] font-medium transition-colors ${
                            isVoted
                              ? "bg-[#007AFF] text-white"
                              : "bg-white text-[#3A3A3C] ring-1 ring-[#E5E5EA] hover:bg-[#F2F2F7]"
                          }`}
                        >
                          {isVoted ? "Selected Winner" : "Pick Winner"}
                        </button>
                      ) : (
                        <p className="mt-1.5 line-clamp-2 text-[10px] text-red-600">{c.error}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {activeCandidate?.ats && activeCandidate.ats.missing.length > 0 && (
                <div className="mt-2.5 text-[11px] text-[#6E6E73]">
                  <span className="font-medium text-[#3A3A3C]">Unmatched keywords:</span>{" "}
                  {activeCandidate.ats.missing.slice(0, 6).join(", ")}
                </div>
              )}
            </section>
          )}

          {/* Card 5: Mobile selectors (hidden on lg) */}
          <section className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-white p-4 lg:hidden">
            <h2 className="text-[14px] font-semibold text-[#1C1C1E]">Layout</h2>
            <TemplatePicker
              template={template}
              accent={accent}
              onTemplate={setTemplate}
              onAccent={setAccent}
            />
            <div className="flex gap-2">
              <div className="flex flex-1 rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
                {(["auto", "en", "fr", "ar"] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setLanguageOverride(val)}
                    className={`flex-1 rounded-[8px] py-1 uppercase ${
                      languageOverride === val ? "bg-white text-[#007AFF] shadow-sm" : "text-[#6E6E73]"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              <div className="flex rounded-[10px] bg-[#EFEFF4] p-0.5 text-[12px] font-medium">
                <button
                  type="button"
                  onClick={() => setPageMode("single")}
                  className={`rounded-[8px] px-2.5 py-1 ${
                    pageMode === "single" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
                  }`}
                >
                  1p
                </button>
                <button
                  type="button"
                  onClick={() => setPageMode("multi")}
                  className={`rounded-[8px] px-2.5 py-1 ${
                    pageMode === "multi" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
                  }`}
                >
                  2p+
                </button>
              </div>
            </div>
          </section>

          {/* Card 6: Collapsible Layout Tuning */}
          <section className="rounded-2xl border border-[#E5E5EA] bg-white">
            <button
              type="button"
              onClick={() => setLayoutOpen((v) => !v)}
              className="flex w-full items-center justify-between p-4 text-[14px] font-semibold text-[#1C1C1E]"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#6E6E73]" strokeWidth={1.6} />
                Layout & Spacing
              </span>
              {layoutOpen ? (
                <ChevronUp className="h-4 w-4 text-[#8E8E93]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#8E8E93]" />
              )}
            </button>
            {layoutOpen && (
              <div className="space-y-3 border-t border-[#E5E5EA] p-4 pt-3 text-[12px]">
                <label className="flex items-center justify-between">
                  <span className="text-[#3A3A3C]">Manual fine-tuning</span>
                  <input
                    type="checkbox"
                    checked={useManualLayout}
                    onChange={(e) => setUseManualLayout(e.target.checked)}
                    className="h-4 w-4 accent-[#007AFF]"
                  />
                </label>

                <div className={useManualLayout ? "" : "opacity-50"}>
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#6E6E73]">Font scale</span>
                    <span className="tabular-nums text-[#1C1C1E]">
                      {Math.round(overrides.fontScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.15}
                    step={0.01}
                    disabled={!useManualLayout}
                    value={overrides.fontScale}
                    onChange={(e) =>
                      setOverrides((o) => ({ ...o, fontScale: Number(e.target.value) }))
                    }
                    className="ios-slider"
                  />
                </div>

                <div className={useManualLayout ? "" : "opacity-50"}>
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#6E6E73]">Density</span>
                    <span className="tabular-nums text-[#1C1C1E]">
                      {overrides.density < 0.35
                        ? "Airy"
                        : overrides.density > 0.65
                          ? "Tight"
                          : "Balanced"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={!useManualLayout}
                    value={overrides.density}
                    onChange={(e) =>
                      setOverrides((o) => ({ ...o, density: Number(e.target.value) }))
                    }
                    className="ios-slider"
                  />
                </div>

                <div className={useManualLayout ? "" : "opacity-50"}>
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#6E6E73]">Margins</span>
                    <span className="tabular-nums text-[#1C1C1E]">{overrides.marginMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={9}
                    max={18}
                    step={0.5}
                    disabled={!useManualLayout}
                    value={overrides.marginMm}
                    onChange={(e) =>
                      setOverrides((o) => ({ ...o, marginMm: Number(e.target.value) }))
                    }
                    className="ios-slider"
                  />
                </div>
              </div>
            )}
          </section>

          {/* AI Changes Review Drawer Card */}
          {showChanges && (
            <section className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <h2 className="mb-2 text-[14px] font-semibold text-[#1C1C1E]">AI Edit Summary</h2>
              {doc.aiChanges.length === 0 ? (
                <p className="text-[12px] text-[#6E6E73]">
                  Tailor your resume to review bullet rewrites, keyword alignments, and claim checks.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {doc.aiChanges.map((c, idx) => (
                    <div key={idx} className="rounded-xl bg-[#F8F8FA] p-2.5 text-[12px]">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-medium capitalize text-[#1C1C1E]">
                          {c.section} · {c.changeType.replace("_", " ")}
                        </span>
                        {c.ungroundedClaim && (
                          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Verify claim
                          </span>
                        )}
                      </div>
                      <p className="text-[#3A3A3C]">{c.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </aside>

        {/* Right live A4 desk canvas */}
        <div
          ref={previewPaneRef}
          className={`zeta-print-pane soft-scroll flex flex-col items-center overflow-auto bg-[#F2F2F7] px-6 py-6 ${
            // Kept laid out off-screen on phones: the one-page fit has to measure the real sheet.
            mobileTab === "preview"
              ? "relative"
              : "invisible fixed left-[-200vw] top-0 w-screen lg:visible lg:relative lg:left-auto lg:top-auto lg:w-auto"
          }`}
        >
          {/* Quiet preview metadata bar */}
          <div className="zeta-no-print mb-4 flex w-full max-w-[820px] items-center justify-between text-[12px] text-[#6E6E73]">
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>
                A4 · {SECTION_LABELS[doc.language].name} ({doc.direction.toUpperCase()})
              </span>
              {pageMode === "single" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                    fitMeta.overflow
                      ? "bg-amber-100 text-amber-800"
                      : "bg-white text-[#3A3A3C] ring-1 ring-[#E5E5EA]"
                  }`}
                >
                  {fitMeta.overflow ? "Overflows 1 page — try Multi" : `${fitMeta.fillPct}% filled`}
                </span>
              )}
              <span className="hidden text-[#8E8E93] sm:inline">· Click any part to edit, move or delete it</span>
            </div>
            <div className="flex rounded-[8px] bg-[#E5E5EA]/70 p-0.5 font-medium">
              <button
                type="button"
                onClick={() => setZoomMode("fit")}
                className={`rounded-[6px] px-2 py-0.5 ${
                  zoomMode === "fit" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
                }`}
              >
                Fit
              </button>
              <button
                type="button"
                onClick={() => setZoomMode("100")}
                className={`rounded-[6px] px-2 py-0.5 tabular-nums ${
                  zoomMode === "100" ? "bg-white text-[#1C1C1E] shadow-sm" : "text-[#6E6E73]"
                }`}
              >
                100%
              </button>
            </div>
          </div>

          <AddRow doc={doc} onAddEntry={(key) => handleAddEntry(key)} onAddField={handleAddField} />

          {/* Floating A4 paper */}
          <div
            ref={sheetFrameRef}
            style={{
              width: `${((210 * 96) / 25.4) * previewScale}px`,
              minHeight: `${((297 * 96) / 25.4) * previewScale}px`,
            }}
            className="zeta-print-frame relative flex justify-center"
          >
            <div
              className="zeta-print-frame"
              style={{
                transform: `scale(${previewScale})`,
                transformOrigin: "top center",
              }}
            >
              <ResumeSheet
                doc={doc}
                template={template}
                accent={accent}
                vars={vars}
                pageMode={pageMode}
                showChanges={showChanges}
                sheetRef={sheetRef}
                onChange={setDoc}
                onEditPhoto={handleEditPhoto}
                selected={selection?.path ?? null}
                onSelect={selectPath}
                onSplitBullet={handleSplitBullet}
                onRemoveBlankBullet={handleRemoveBlankBullet}
              />
            </div>
            {selection && selection.path.section !== "header" && (
              <EditBar
                doc={doc}
                layout={TEMPLATE_LAYOUTS[template]}
                selection={selection}
                frameRef={sheetFrameRef}
                onDepth={(depth) => setSelection({ ...selection, depth })}
                onMove={handleMove}
                onAddEntry={handleAddEntry}
                onAddBullet={handleAddBullet}
                onRemove={handleRemove}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
