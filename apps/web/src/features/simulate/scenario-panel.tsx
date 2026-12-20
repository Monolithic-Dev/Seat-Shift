"use client";

import { useState } from "react";

import type { SnapshotDTO } from "@/lib/api/generated";
import { count } from "@/shared/text";
import { SMALL_BUTTON, SMALL_PRIMARY_BUTTON } from "@/shared/ui/button-styles";
import { CheckboxField, NumberField, SelectField } from "@/shared/ui/fields";

import {
  countChanges,
  guestsArrive,
  guestsCancel,
  MAX_CHANGES,
  MAX_FAMILY,
  needsAccess,
  pairChanges,
  READY_MADE,
  tableCloses,
  touched,
  type Scenario,
} from "./scenarios";
import type { Simulation } from "./use-simulation";

type ScenarioPanelProps = {
  snapshot: SnapshotDTO;
  simulation: Simulation;
  onSolve: () => void;
};

/** Where the organizer says what happens, and asks for new seats. */
export function ScenarioPanel({ snapshot, simulation, onSolve }: ScenarioPanelProps) {
  const { scenarios, add, removeAt, clear, isSolving } = simulation;
  const changes = countChanges(scenarios);
  const isTooMany = changes > MAX_CHANGES;
  const unseated = snapshot.guests.length - snapshot.assignments.length;

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold">What happens?</h3>
        <ul className="mt-2 grid gap-1.5">
          {READY_MADE.map(({ name, build }) => (
            <li key={name}>
              <button
                type="button"
                disabled={isSolving || build(snapshot, scenarios, () => 0) === null}
                onClick={() => {
                  const scenario = build(snapshot, scenarios, Math.random);
                  if (scenario) add(scenario);
                }}
                className="min-h-10 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-left text-sm hover:border-control hover:bg-ink/4 disabled:opacity-45"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
        <CustomScenario snapshot={snapshot} waiting={scenarios} onAdd={add} />
      </section>

      <section>
        <h3 className="text-sm font-semibold">Try this</h3>
        {scenarios.length === 0 ? (
          <p className="mt-1 text-sm text-muted">
            {unseated > 0
              ? `${count(unseated, "guest")} without a seat. Find seats for everyone, or add what happens first.`
              : "Nothing added yet. You can also look for a better plan for the guests you have."}
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {scenarios.map(({ title }, i) => (
              <li key={i} className="flex items-start justify-between gap-2">
                <span className="wrap-anywhere">{title}</span>
                <button
                  type="button"
                  aria-label={`Remove: ${title}`}
                  disabled={isSolving}
                  onClick={() => removeAt(i)}
                  className="shrink-0 text-muted underline underline-offset-4 hover:text-ink"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {isTooMany && (
          <p role="status" className="mt-2 text-sm text-together">
            This is {changes} changes. Remove some to get to {MAX_CHANGES} or fewer.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isSolving || isTooMany || snapshot.seats.length === 0}
            onClick={onSolve}
            className={SMALL_PRIMARY_BUTTON}
          >
            {isSolving
              ? "Looking for seats…"
              : scenarios.length > 0
                ? "Find seats"
                : unseated > 0
                  ? "Seat everyone"
                  : "Improve the seating"}
          </button>
          {scenarios.length > 0 && (
            <button type="button" disabled={isSolving} onClick={clear} className={SMALL_BUTTON}>
              Clear
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

const KINDS = {
  arrive: "Guests arrive",
  cancel: "A guest cancels",
  close: "A table cannot be used",
  access: "A guest needs an accessible seat",
  together: "Two guests must sit together",
  apart: "Two guests must sit apart",
};
type Kind = keyof typeof KINDS;

type CustomScenarioProps = {
  snapshot: SnapshotDTO;
  waiting: Scenario[];
  onAdd: (scenario: Scenario) => void;
};

function CustomScenario({ snapshot, waiting, onAdd }: CustomScenarioProps) {
  const [kind, setKind] = useState<Kind>("arrive");
  const [size, setSize] = useState(2);
  const [needsAccessible, setNeedsAccessible] = useState(false);
  const [together, setTogether] = useState(true);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");

  const busy = touched(waiting);
  const byName = (a: [string, string], b: [string, string]) =>
    a[1].localeCompare(b[1], undefined, { numeric: true });
  const guests = snapshot.guests
    .filter((guest) => !busy.guests.has(guest.guestId))
    .filter((guest) => kind !== "access" || !guest.needsAccessible)
    .map(({ guestId, alias }): [string, string] => [guestId, alias])
    .sort(byName);
  const tables = snapshot.tables
    .filter(({ tableId }) =>
      snapshot.seats.some(
        (seat) => seat.tableId === tableId && seat.usable && !busy.seats.has(seat.seatId),
      ),
    )
    .map(({ tableId, label }): [string, string] => [tableId, label])
    .sort(byName);
  const isPair = kind === "together" || kind === "apart";
  const options = kind === "close" ? tables : guests;
  const chosen = options.some(([id]) => id === first) ? first : "";
  const other = guests.some(([id]) => id === second) && second !== chosen ? second : "";
  const isReady = kind === "arrive" || (chosen !== "" && (!isPair || other !== ""));

  function build(): Scenario {
    switch (kind) {
      case "arrive":
        return guestsArrive(snapshot, waiting, { size, needsAccessible, together });
      case "cancel":
        return guestsCancel(snapshot, [chosen]);
      case "close":
        return tableCloses(snapshot, chosen);
      case "access":
        return needsAccess(snapshot, chosen);
      case "together":
      case "apart":
        return pairChanges(snapshot, waiting, kind === "together", chosen, other);
    }
  }

  return (
    <details className="mt-2 rounded-lg border border-line px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium">Something else</summary>
      <div className="mt-3 space-y-3">
        <SelectField label="What happens" value={kind} options={KINDS} onChange={setKind} />
        {kind === "arrive" ? (
          <>
            <NumberField
              label="How many"
              min={1}
              max={MAX_FAMILY}
              value={size}
              onChange={(next) => setSize(Math.round(next))}
            />
            <div>
              <CheckboxField label="They must share a table" checked={together} onChange={setTogether} />
              <CheckboxField
                label="One needs an accessible seat"
                checked={needsAccessible}
                onChange={setNeedsAccessible}
              />
            </div>
          </>
        ) : (
          <SelectField<string>
            label={kind === "close" ? "Table" : "Guest"}
            value={chosen}
            options={[["", "Choose"], ...options]}
            onChange={setFirst}
          />
        )}
        {isPair && (
          <SelectField<string>
            label="Other guest"
            value={other}
            options={[["", "Choose"], ...guests.filter(([id]) => id !== chosen)]}
            onChange={setSecond}
          />
        )}
        <button
          type="button"
          disabled={!isReady}
          onClick={() => onAdd(build())}
          className={SMALL_BUTTON}
        >
          Add
        </button>
      </div>
    </details>
  );
}
