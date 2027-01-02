"use client";

import { useRef, useState } from "react";
import type { Improvement } from "@/lib/autosave";
import { readContact } from "@/lib/contact-words";
import { applyEdits, didSo, MAX_MESSAGE, withoutPerson, type CvEdit, type Done } from "@/lib/cv-edits";
import type { EditAnswer, EditKind } from "@/lib/llm/edit";
import { isBlankResume } from "@/lib/edit-resume";
import type { ResumeDocument, ResumeLanguage } from "@/lib/schema";
import { countStep } from "@/lib/visits";
import { isWhole, marksOf, whatChanged, type WholeKind } from "@/lib/whole-cv";

/**
 * "same": it stood on the CV like that already. "refused": they did not say it, so it is not written.
 * "good" and "short": there was nothing to write better, or to shorten.
 */
export type Reply = "changed" | "same" | "refused" | "good" | "short" | Exclude<EditKind, "change">;

/** What came of changing the whole CV. */
export interface WholeCv {
  doc: ResumeDocument;
  /** Kept with the CV, so that the next version starts from the person's own text. */
  improvement: Improvement | null;
}

/** One message and what came of it. Kept only while the app is open, never saved. */
export interface ChatTurn {
  id: number;
  cvId: string;
  /** Empty when they tapped something instead of writing. */
  said: string;
  /** What the AI read of it, without phone number and addresses. */
  heard: string;
  did: string;
  reply: Reply;
  /** Something was left out, because they did not say it. */
  refused: boolean;
  done: Done[];
  marks: string[];
  /** Jobs that were added, by id. */
  jobs: string[];
  /** Lines for a job, when they did not say which one. */
  waiting: string[];
  before: ResumeDocument;
  after: ResumeDocument;
  /** Changed together with the whole CV, and taken back with it. */
  improvement?: { before: Improvement | null; after: Improvement | null };
  undone: boolean;
}

export const isChange = (turn: Pick<ChatTurn, "before" | "after">) => turn.before !== turn.after;

/** The newest change that can be taken back: only while the CV is exactly as that change left it. */
export function undoable(turns: ChatTurn[], doc: ResumeDocument): ChatTurn | null {
  const last = turns.filter((turn) => isChange(turn) && !turn.undone).at(-1);
  return last?.after === doc ? last : null;
}

/** Makes the changes on `doc`, and says what came of them. */
export function turnFrom(
  doc: ResumeDocument,
  { said, heard, edits, refused, kind }: { said: string; heard: string; edits: CvEdit[]; refused: boolean; kind: EditKind }
): Omit<ChatTurn, "id" | "cvId"> {
  const isContact = (edit: CvEdit) => edit.do === "contact";
  const waiting = edits.flatMap((edit) => (edit.do === "line" && edit.job === null ? [edit.text] : []));
  const contact = applyEdits(doc, edits.filter(isContact));
  const rest = applyEdits(contact.doc, edits.filter((edit) => !isContact(edit)));
  const done = [...contact.done, ...rest.done];
  return {
    said,
    heard,
    // A phone number must not reach the AI with the next message either.
    did: didSo(rest.done).slice(0, 1_500),
    reply: done.length ? "changed" : refused ? "refused" : kind === "change" ? "same" : kind,
    refused,
    done,
    marks: [...contact.marks, ...rest.marks],
    jobs: rest.jobs,
    waiting,
    before: doc,
    after: done.length ? rest.doc : doc,
    undone: false,
  };
}

const DID: Record<WholeKind, string> = {
  rewrite: "wrote the whole CV again",
  shorter: "made the whole CV shorter",
  translate: "translated the whole CV",
};

/** What came of a change to the whole CV. Without `made` it was never asked of the AI. */
export function wholeTurn(
  kind: WholeKind,
  { said, heard, before, improvement, made }: { said: string; heard: string; before: ResumeDocument; improvement: Improvement | null; made: WholeCv }
): Omit<ChatTurn, "id" | "cvId"> {
  const isTranslated = made.doc.language !== before.language;
  const done = isTranslated ? [] : whatChanged(before, made.doc, made.doc.aiChanges, kind === "shorter" ? [] : made.improvement?.hidden);
  const isNew = isTranslated || done.length > 0;
  return {
    ...noChange(before, isNew ? kind : kind === "shorter" ? "short" : kind === "rewrite" ? "good" : "same", { said, heard }),
    did: isNew ? DID[kind] : "nothing",
    done,
    marks: isTranslated ? [] : marksOf(made.doc, done),
    after: isNew ? made.doc : before,
    ...(isNew ? { improvement: { before: improvement, after: made.improvement } } : {}),
  };
}

const noChange = (doc: ResumeDocument, reply: Reply, { said, heard }: { said: string; heard: string }): Omit<ChatTurn, "id" | "cvId"> => ({
  said, heard, did: "nothing", reply, refused: false, done: [], marks: [], jobs: [], waiting: [], before: doc, after: doc, undone: false,
});

/** The same message, once they tapped the job it is about. */
export function withJob(turn: ChatTurn, doc: ResumeDocument, job: string): ChatTurn {
  const edits = turn.waiting.map((text): CvEdit => ({ do: "line", job, text }));
  const next = turnFrom(doc, { said: turn.said, heard: turn.heard, edits, refused: turn.refused, kind: "change" });
  // What the message had changed already is taken back with the rest, unless they edited in between.
  const goesOn = turn.done.length > 0 && !turn.undone && turn.after === doc;
  if (!goesOn) return { ...turn, ...next };
  return {
    ...turn,
    did: isChange(next) ? `${turn.did}; ${next.did}` : turn.did,
    done: [...turn.done, ...next.done],
    marks: [...turn.marks, ...next.marks],
    waiting: [],
    after: next.after,
  };
}

interface Args {
  cvId: string;
  doc: ResumeDocument;
  /** The latest CV, with text that was still being typed on it. */
  latest: () => ResumeDocument;
  /** Without `improvement`, that stays as it is. */
  setDoc: (doc: ResumeDocument, improvement?: Improvement | null) => void;
  improvement: () => Improvement | null;
  ask: (body: object) => Promise<{ edit: EditAnswer } | null>;
  /** Null when it failed, and they have been told why. */
  change: (kind: WholeKind, to?: ResumeLanguage) => Promise<WholeCv | null>;
  onLost: () => void;
}

/** What somebody tells Karim to change on the finished CV, and the way back from each change. */
export function useKarimChat({ cvId, doc, latest, setDoc, improvement, ask, change, onLost }: Args) {
  const [all, setAll] = useState<ChatTurn[]>([]);
  const nextId = useRef(1);
  const turns = all.filter((turn) => turn.cvId === cvId);
  const undo = undoable(turns, doc);
  const newest = turns.at(-1);

  const add = (turn: Omit<ChatTurn, "id" | "cvId">) => {
    if (isChange(turn)) {
      setDoc(turn.after, turn.improvement?.after);
      countStep("cv-told");
    }
    setAll((prev) => [...prev, { ...turn, id: nextId.current++, cvId }]);
  };

  /** Changes the whole CV. False when it did not get through. */
  const whole = async (kind: WholeKind, to: ResumeLanguage | undefined, said: string, heard = ""): Promise<boolean> => {
    const sent = latest();
    const isThere = kind === "translate" && to === sent.language;
    if (isBlankResume(sent) || isThere || (kind === "translate" && !to)) {
      add(noChange(sent, isBlankResume(sent) ? "better" : isThere ? "same" : "translate", { said, heard }));
      return true;
    }
    const before = improvement();
    const made = await change(kind, to);
    if (!made) return false;
    if (latest() !== sent) {
      onLost();
      return false;
    }
    add(wholeTurn(kind, { said, heard, before: sent, improvement: before, made }));
    return true;
  };

  return {
    turns,
    undoId: undo?.id ?? null,
    /** The parts of the CV to show in yellow. */
    marks: undo && undo === newest ? undo.marks : [],
    whole,

    /** False when it did not get through, so the message can stay in its field. */
    tell: async (message: string): Promise<boolean> => {
      const said = message.trim().slice(0, MAX_MESSAGE);
      if (!said) return false;
      const sent = latest();
      const { edits: contact, rest } = readContact(said);
      const heard = rest.slice(0, MAX_MESSAGE);
      if (!heard) {
        add(turnFrom(sent, { said, heard, edits: contact, refused: false, kind: "change" }));
        return true;
      }
      const before = turns
        .filter((turn) => turn.heard)
        .slice(-2)
        .map((turn) => ({ said: turn.heard, did: turn.undone ? "nothing, they took it back" : turn.did }));
      const answer = await ask({ message: heard, before, doc: withoutPerson(sent) });
      if (!answer) return false;
      // The changes point at places on the CV that was sent.
      if (latest() !== sent) {
        onLost();
        return false;
      }
      const { edits, refused, kind, to } = answer.edit;
      if (isWhole(kind) && !edits.length) {
        // A phone number in the same message goes on the CV first, as a change of its own.
        const first = contact.length ? turnFrom(sent, { said, heard: "", edits: contact, refused: false, kind: "change" }) : null;
        if (first) add(first);
        const isDone = await whole(kind, to, first ? "" : said, heard);
        return isDone || first !== null;
      }
      add(turnFrom(sent, { said, heard, edits: [...contact, ...edits], refused, kind }));
      return true;
    },

    takeBack: () => {
      if (!undo) return;
      setDoc(undo.before, undo.improvement?.before);
      setAll((prev) => prev.map((turn) => (turn.id === undo.id ? { ...turn, undone: true } : turn)));
      countStep("cv-told-undone");
    },

    /** Puts the waiting lines of a message in the job they tapped. */
    choose: (id: number, job: string) => {
      const turn = turns.find((x) => x.id === id);
      if (!turn) return;
      const next = withJob(turn, latest(), job);
      setDoc(next.after);
      if (!isChange(turn) && isChange(next)) countStep("cv-told");
      setAll((prev) => prev.map((x) => (x.id === id ? next : x)));
    },

    /** Usual tasks that they ticked for a job they just added. */
    addTasks: (job: string, lines: string[]) =>
      add(
        turnFrom(latest(), {
          said: "",
          heard: "",
          edits: lines.map((text) => ({ do: "line", job, text })),
          refused: false,
          kind: "change",
        })
      ),
  };
}
