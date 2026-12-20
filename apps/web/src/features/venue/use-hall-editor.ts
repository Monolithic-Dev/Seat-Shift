"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useReducer, useRef } from "react";

import { useSaveDraft } from "@/features/events/event-mutations";
import { eventDetailQuery } from "@/features/events/event-queries";
import { isApiError } from "@/lib/api/client";
import type { EventDetailDTO } from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

import { editorReducer, isSaved, startEditor, type Saved } from "./hall-history";
import { isSamePlan, type Plan } from "./plan";

/** Long enough to take several edits at once, short enough to feel saved. */
const SAVE_DELAY_MS = 800;

export type HallDetail = EventDetailDTO & { layout: NonNullable<EventDetailDTO["layout"]> };

const toSaved = ({ event, snapshot, layout }: HallDetail): Saved => ({
  plan: { info: event.info, snapshot, layout },
  version: event.draftVersion,
});

/** Edits a draft with undo, and saves it one request at a time. */
export function useHallEditor(detail: HallDetail) {
  const { eventId, draftVersion } = detail.event;
  const ownerId = useOwnerId();
  const client = useQueryClient();
  const { mutateAsync } = useSaveDraft(eventId);
  const [editor, dispatch] = useReducer(editorReducer, toSaved(detail), startEditor);
  const isIdle = editor.save.state === "idle";
  const hasChanges = !isSaved(editor);

  // Another tab saved, and there is nothing here to lose.
  if (isIdle && !hasChanges && draftVersion > editor.version) {
    dispatch({ type: "load", saved: toSaved(detail) });
  }

  const latest = useRef(editor);
  useEffect(() => {
    latest.current = editor;
  }, [editor]);
  /** The save in progress, which the next one waits for. */
  const running = useRef<Promise<number | null> | null>(null);

  const send = useCallback(async (): Promise<number | null> => {
    const { present: plan, version } = latest.current;
    const { info, snapshot, layout } = plan;
    dispatch({ type: "saving" });
    const readLatest = async () =>
      toSaved(
        (await client.fetchQuery({
          ...eventDetailQuery(ownerId, eventId),
          staleTime: 0,
        })) as HallDetail,
      );
    const finish = (saved: Saved) => {
      latest.current = editorReducer(latest.current, { type: "saved", saved });
      dispatch({ type: "saved", saved });
      return saved.version;
    };
    try {
      const body = { expectedDraftVersion: version, info, snapshot, layout };
      const { event } = await mutateAsync(body);
      return finish({ plan, version: event.draftVersion });
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      if (!isApiError(error) || error.status !== 409) {
        dispatch({ type: "failed", error });
        return null;
      }
      try {
        const theirs = await readLatest();
        // An earlier save that seemed to fail may have arrived after all.
        if (isSamePlan(theirs.plan, plan)) {
          return finish({ plan, version: theirs.version });
        }
        dispatch({ type: "conflict", theirs });
      } catch {
        dispatch({ type: "failed", error });
      }
      return null;
    }
  }, [client, eventId, mutateAsync, ownerId]);

  /** Saves what is on screen and gives its version, or `null` if it could not. */
  const saveNow = useCallback(async (): Promise<number | null> => {
    while (running.current) {
      if ((await running.current) === null) return null;
    }
    if (isSaved(latest.current)) return latest.current.version;
    if (latest.current.save.state === "conflict") return null;
    running.current = send().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [send]);

  useEffect(() => {
    if (!hasChanges || !isIdle) return;
    const timer = setTimeout(() => void saveNow(), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [editor.present, hasChanges, isIdle, saveNow]);

  // Leaving the page must not lose the last edit.
  useEffect(() => () => void saveNow(), [saveNow]);
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  const edit = useCallback(
    (change: (plan: Plan) => Plan, tag?: string) =>
      dispatch({ type: "edit", change, tag }),
    [],
  );

  return { editor, dispatch, edit, saveNow, hasChanges };
}

export type HallEditor = ReturnType<typeof useHallEditor>;
