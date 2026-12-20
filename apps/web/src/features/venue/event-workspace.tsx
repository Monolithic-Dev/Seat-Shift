"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { usePublishEvent } from "@/features/events/event-mutations";
import { useEvent } from "@/features/events/event-queries";
import { useCommitOption } from "@/features/repair/repair-mutations";
import { revisionDetailQuery } from "@/features/revisions/revision-queries";
import type { Found } from "@/features/simulate/use-simulation";
import { planWith } from "@/features/simulate/use-simulation";
import { withIdempotencyKey } from "@/lib/api/client";
import type { EventDetailDTO, EventSummaryDTO, OptionDTO } from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";
import { QUIET_BUTTON, SMALL_BUTTON, SMALL_PRIMARY_BUTTON } from "@/shared/ui/button-styles";
import { getErrorCopy } from "@/shared/ui/error-copy";
import { usePageTitle } from "@/shared/ui/page-title";
import { QueryView } from "@/shared/ui/query-view";

import { Studio } from "./studio";
import { useHallEditor, type HallDetail, type HallEditor } from "./use-hall-editor";

const LOADING = <p className="p-5 text-muted">Loading the hall…</p>;

export function EventWorkspace({ eventId }: { eventId: string }) {
  return (
    <QueryView
      query={useEvent(eventId)}
      loading={LOADING}
      empty={null}
      isEmpty={() => false}
      quiet
    >
      {(detail) =>
        hasHall(detail) ? (
          detail.event.status === "DRAFT" ? (
            <DraftEvent detail={detail} />
          ) : (
            <PublishedEvent event={detail.event} />
          )
        ) : (
          <EmptyEvent title={detail.event.title} />
        )
      }
    </QueryView>
  );
}

const hasHall = (detail: EventDetailDTO): detail is HallDetail => detail.layout !== null;

function EmptyEvent({ title }: { title: string }) {
  usePageTitle(title);
  return (
    <p className="grid min-h-80 place-items-center p-6 text-center text-muted">
      This event does not have a hall yet.
    </p>
  );
}

/** An event that can still change in every way. */
function DraftEvent({ detail }: { detail: HallDetail }) {
  const hall = useHallEditor(detail);
  const { editor, dispatch, edit, saveNow } = hall;
  usePageTitle(editor.present.snapshot.title);

  async function accept(found: Found, option: OptionDTO) {
    const { title } = editor.present.snapshot;
    edit((plan) => ({ ...plan, snapshot: { ...planWith(found, option), title } }));
  }

  return (
    <Studio
      event={detail.event}
      plan={editor.present}
      draft={{
        edit,
        settle: () => dispatch({ type: "settle" }),
        undo: () => dispatch({ type: "undo" }),
        redo: () => dispatch({ type: "redo" }),
      }}
      beforeSolve={async () => (await saveNow()) !== null}
      onAccept={accept}
      actions={
        <>
          <div className="flex gap-1">
            <button
              type="button"
              disabled={editor.past.length === 0}
              onClick={() => dispatch({ type: "undo" })}
              className={QUIET_BUTTON}
            >
              Undo
            </button>
            <button
              type="button"
              disabled={editor.future.length === 0}
              onClick={() => dispatch({ type: "redo" })}
              className={QUIET_BUTTON}
            >
              Redo
            </button>
          </div>
          <SaveStatus hall={hall} />
          <PublishButton eventId={detail.event.eventId} saveNow={saveNow} />
        </>
      }
      notice={
        editor.save.state === "conflict" && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 border-b border-glow bg-glow/15 px-5 py-2 text-sm"
          >
            <p>
              This event was also changed somewhere else, so your last changes are not saved.
            </p>
            <button
              type="button"
              className={SMALL_BUTTON}
              onClick={() => dispatch({ type: "keepMine" })}
            >
              Keep my version
            </button>
            <button
              type="button"
              className={SMALL_BUTTON}
              onClick={() =>
                editor.save.state === "conflict" &&
                dispatch({ type: "load", saved: editor.save.theirs })
              }
            >
              Use the other version
            </button>
          </div>
        )
      }
    />
  );
}

function SaveStatus({ hall: { editor, hasChanges, saveNow } }: { hall: HallEditor }) {
  if (editor.save.state === "failed") {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-together">
        Not saved. {getErrorCopy(editor.save.error).message}
        <button type="button" onClick={() => void saveNow()} className={SMALL_BUTTON}>
          Try again
        </button>
      </p>
    );
  }
  if (editor.save.state === "conflict") return null;
  const isSaving = hasChanges || editor.save.state === "saving";
  return <p className="text-sm text-muted">{isSaving ? "Saving…" : "Saved"}</p>;
}

type PublishButtonProps = { eventId: string; saveNow: HallEditor["saveNow"] };

function PublishButton({ eventId, saveNow }: PublishButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const publish = usePublishEvent(eventId);

  async function confirm() {
    const version = await saveNow();
    if (version === null) return dialog.current?.close();
    publish.mutate(withIdempotencyKey({ expectedDraftVersion: version }));
  }

  return (
    <div className="ml-auto">
      <button
        type="button"
        className={SMALL_PRIMARY_BUTTON}
        onClick={() => dialog.current?.showModal()}
      >
        Publish
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="publish-title"
        onClose={() => publish.reset()}
        className="m-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id="publish-title" className="text-lg font-semibold">
          Publish this event?
        </h2>
        <p className="mt-2 text-sm text-muted">
          The hall and the guest list can no longer be edited after this. You can still simulate
          changes and save the plans you accept, and each one is kept as a new version.
        </p>
        {publish.isError && (
          <p role="alert" className="mt-3 text-sm text-together">
            {getErrorCopy(publish.error).message} Every table needs a chair, and every guest with a
            seat has to fit it.
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={SMALL_BUTTON} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            disabled={publish.isPending}
            className={SMALL_PRIMARY_BUTTON}
            onClick={() => void confirm()}
          >
            {publish.isPending ? "Publishing…" : "Publish"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

/** A published event: the hall is fixed, and accepted plans become versions. */
function PublishedEvent({ event }: { event: EventSummaryDTO }) {
  const { eventId, headRevision } = event;
  const ownerId = useOwnerId();
  const client = useQueryClient();
  const commit = useCommitOption(eventId);
  const revision = useQuery({
    ...revisionDetailQuery(ownerId, eventId, headRevision),
    placeholderData: keepPreviousData,
  });
  usePageTitle(event.title);

  async function accept({ result }: Found, option: OptionDTO) {
    const { revision: saved } = await commit.mutateAsync(
      withIdempotencyKey({
        solveId: result.solveId,
        candidateId: option.candidateId,
        expectedRevision: result.baseRevision,
      }),
    );
    // Wait for the new version, so the guests do not walk back for a moment.
    await client.ensureQueryData(revisionDetailQuery(ownerId, eventId, saved.revision));
  }

  return (
    <QueryView query={revision} loading={LOADING} empty={null} isEmpty={() => false} quiet>
      {({ snapshot, layout }) =>
        layout ? (
          <Studio
            event={event}
            plan={{ info: event.info, snapshot, layout }}
            onAccept={accept}
            isAccepting={commit.isPending}
            acceptError={commit.error}
            actions={
              <p className="text-sm text-muted">
                Published, version {headRevision}. The hall can no longer change.
              </p>
            }
          />
        ) : (
          <EmptyEvent title={event.title} />
        )
      }
    </QueryView>
  );
}
