"use client";

import { GUESTS, tableOf } from "./seating";
import {
  isBusy,
  type SeatingDemo,
  type SeatingDemoState,
} from "./use-seating-demo";

const SORTED_GUESTS = [...GUESTS].sort();

/** Lets a visitor seat any two guests together. */
export function RequestPanel({ demo }: { demo: SeatingDemo }) {
  const { state, dispatch } = demo;
  const busy = isBusy(state);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({ type: "request" });
      }}
      className="w-full rounded-3xl border border-line bg-surface p-5 shadow-[0_18px_50px_-24px_rgb(4_30_22/0.45)]"
    >
      <h2 className="sr-only">Seat two guests together</h2>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        {([0, 1] as const).map((slot) => (
          <label key={slot} className="text-sm text-muted">
            {slot === 0 ? "Seat" : "Next to"}
            <select
              value={state.selected[slot]}
              disabled={busy}
              onChange={(event) =>
                dispatch({ type: "choose", slot, guest: event.target.value })
              }
              className="mt-1 block h-12 w-full rounded-xl border border-control bg-surface px-3 text-base font-medium text-ink disabled:opacity-100"
            >
              {SORTED_GUESTS.map((guest) => (
                <option key={guest}>{guest}</option>
              ))}
            </select>
          </label>
        ))}
        <button
          type="submit"
          disabled={busy}
          className="col-span-2 inline-flex min-h-12 items-center justify-center rounded-xl bg-ink px-6 font-medium text-page transition hover:opacity-85 active:scale-[0.99] disabled:opacity-60 sm:col-span-1 sm:w-40"
        >
          {busy ? "Moving…" : "Seat together"}
        </button>
      </div>

      <div className="mt-3 flex min-h-11 items-center justify-between gap-4">
        {/* Announced once a visitor takes over, not while the demo plays. */}
        <p
          aria-live={state.playing ? "off" : "polite"}
          className="text-sm leading-5 text-muted"
        >
          {describe(state)}
        </p>
        {state.playing ? (
          <PanelButton onClick={() => dispatch({ type: "toggle-playing" })}>
            Pause demo
          </PanelButton>
        ) : (
          state.kept.length > 0 &&
          !busy && (
            <PanelButton onClick={() => dispatch({ type: "reset" })}>
              Start over
            </PanelButton>
          )
        )}
      </div>
    </form>
  );
}

function PanelButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mr-3 min-h-11 shrink-0 rounded-full px-3 text-sm font-medium text-ink hover:bg-ink/8"
    >
      {children}
    </button>
  );
}

function describe({ phase, selected, plan, result }: SeatingDemoState): string {
  const [a, b] = selected;
  if (phase === "linking") return `${a} and ${b} asked to sit together.`;
  if (!result) {
    return "Choose two guests here, or click them in the room. Drag to turn it.";
  }
  const table = tableOf(plan.indexOf(a)) + 1;
  if (result.moved.length === 0) {
    return `${a} and ${b} already sit together at table ${table}. Nobody moved.`;
  }
  const moved = result.moved.length;
  const stayed = GUESTS.length - moved;
  const summary = `${a} and ${b} now share table ${table}. ${moved} ${moved === 1 ? "guest" : "guests"} moved and ${stayed} stayed put.`;
  if (result.broken.length === 0) return summary;
  const [c, d] = result.broken[0];
  return `${summary} ${c} and ${d} no longer sit side by side.`;
}
