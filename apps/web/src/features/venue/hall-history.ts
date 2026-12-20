import { isSamePlan, type Plan } from "./plan";

/**
 * The plan on screen, the way back, and how far it has been saved.
 * The API accepts a save only with the version number it last gave out.
 */
export type Editor = {
  past: Plan[];
  present: Plan;
  future: Plan[];
  /** Edits in a row with the same tag, such as one drag, undo together. */
  tag: string | null;
  saved: Plan;
  version: number;
  save:
    | { state: "idle" }
    | { state: "saving" }
    | { state: "failed"; error: Error }
    /** Someone else saved first. `theirs` is what they saved. */
    | { state: "conflict"; theirs: Saved };
};

export type Saved = { plan: Plan; version: number };

export type EditorAction =
  | { type: "edit"; change: (plan: Plan) => Plan; tag?: string }
  | { type: "settle" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "load"; saved: Saved }
  | { type: "saving" }
  | { type: "saved"; saved: Saved }
  | { type: "failed"; error: Error }
  | { type: "conflict"; theirs: Saved }
  | { type: "keepMine" };

const MAX_UNDO = 100;

export function startEditor({ plan, version }: Saved): Editor {
  return {
    past: [],
    present: plan,
    future: [],
    tag: null,
    saved: plan,
    version,
    save: { state: "idle" },
  };
}

export const isSaved = (editor: Editor) => editor.present === editor.saved;

export function editorReducer(editor: Editor, action: EditorAction): Editor {
  const { past, present, future } = editor;
  // A failed save is tried again after the next edit.
  const save = editor.save.state === "failed" ? { state: "idle" as const } : editor.save;

  switch (action.type) {
    case "edit": {
      const next = action.change(present);
      if (next === present) return editor;
      const continues = action.tag !== undefined && action.tag === editor.tag;
      return {
        ...editor,
        past: continues ? past : [...past, present].slice(-MAX_UNDO),
        present: next,
        future: [],
        tag: action.tag ?? null,
        save,
      };
    }
    case "settle":
      return editor.tag === null ? editor : { ...editor, tag: null };
    case "undo":
      if (past.length === 0) return editor;
      return {
        ...editor,
        past: past.slice(0, -1),
        present: past[past.length - 1],
        future: [present, ...future],
        tag: null,
        save,
      };
    case "redo":
      if (future.length === 0) return editor;
      return {
        ...editor,
        past: [...past, present],
        present: future[0],
        future: future.slice(1),
        tag: null,
        save,
      };
    case "load":
      return startEditor(action.saved);
    case "saving":
      return { ...editor, save: { state: "saving" } };
    case "saved": {
      const { plan, version } = action.saved;
      return {
        ...editor,
        saved: isSamePlan(present, plan) ? present : plan,
        version,
        save: { state: "idle" },
      };
    }
    case "failed":
      return { ...editor, save: { state: "failed", error: action.error } };
    case "conflict":
      return { ...editor, save: { state: "conflict", theirs: action.theirs } };
    case "keepMine":
      if (editor.save.state !== "conflict") return editor;
      return {
        ...editor,
        saved: editor.save.theirs.plan,
        version: editor.save.theirs.version,
        save: { state: "idle" },
      };
  }
}
