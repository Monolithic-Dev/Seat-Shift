"use client";

import { useId, useState } from "react";

import { addGuests, LIMITS, seatNames, type Edit, type Plan, type Selection } from "@/features/venue/plan";
import { cleanText, count } from "@/shared/text";
import { SMALL_BUTTON, SMALL_PRIMARY_BUTTON } from "@/shared/ui/button-styles";

import { describeImport, importGuests, parseGuestCsv, type GuestImport } from "./guest-csv";

type GuestsPanelProps = {
  plan: Plan;
  selected: Selection | null;
  onSelect: (selection: Selection) => void;
  /** Leave out to only show the guests. */
  edit?: Edit;
};

/** The guest list: find, add and import guests. */
export function GuestsPanel({ plan, selected, onSelect, edit }: GuestsPanelProps) {
  const [search, setSearch] = useState("");
  const { guests, assignments } = plan.snapshot;
  const names = seatNames(plan.snapshot);
  const seatOf = new Map(assignments.map((item) => [item.guestId, item.seatId]));
  const wanted = search.trim().toLowerCase();
  const shown = guests
    .filter(({ alias }) => alias.toLowerCase().includes(wanted))
    .sort((a, b) => a.alias.localeCompare(b.alias, undefined, { numeric: true }));

  return (
    <div className="space-y-4">
      {edit && <AddGuest plan={plan} edit={edit} />}
      {edit && <ImportGuests plan={plan} edit={edit} />}
      <div>
        <p className="text-sm text-muted">
          {count(guests.length, "guest")}, {assignments.length} with a seat
        </p>
        {guests.length > 8 && (
          <input
            type="search"
            aria-label="Find a guest"
            placeholder="Find a guest"
            value={search}
            onChange={({ target }) => setSearch(target.value)}
            className="mt-2 min-h-9 w-full rounded-lg border border-control bg-surface px-2.5 text-sm"
          />
        )}
        <ul className="mt-2">
          {shown.map(({ guestId, alias }) => (
            <li key={guestId}>
              <button
                type="button"
                aria-pressed={selected?.kind === "guest" && selected.id === guestId}
                onClick={() => onSelect({ kind: "guest", id: guestId })}
                className="flex min-h-9 w-full items-baseline justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-ink/6 aria-pressed:bg-primary aria-pressed:text-on-primary"
              >
                <span className="min-w-0 truncate">{alias}</span>
                <span className="max-w-1/2 shrink-0 truncate text-xs opacity-70">
                  {names.get(seatOf.get(guestId) ?? "") ?? "No seat"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

type EditProps = { plan: Plan; edit: Edit };

function AddGuest({ plan, edit }: EditProps) {
  const [name, setName] = useState("");
  const isFull = plan.snapshot.guests.length >= LIMITS.guest;
  const alias = cleanText(name).trim();
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!alias) return;
        edit((next) => addGuests(next, [{ alias, needsAccessible: false }]));
        setName("");
      }}
    >
      <input
        aria-label="New guest's name"
        placeholder="Guest's name"
        value={name}
        maxLength={80}
        disabled={isFull}
        onChange={({ target }) => setName(target.value)}
        className="min-h-9 min-w-0 flex-1 rounded-lg border border-control bg-surface px-2.5 text-sm"
      />
      <button type="submit" disabled={isFull || !alias} className={SMALL_BUTTON}>
        Add
      </button>
    </form>
  );
}

function ImportGuests({ plan, edit }: EditProps) {
  const [found, setFound] = useState<GuestImport | null>(null);
  const inputId = useId();
  return (
    <details className="rounded-lg border border-line px-3 py-2 text-sm">
      <summary className="cursor-pointer font-medium">Import a CSV file</summary>
      <p className="mt-2 text-muted">
        Name the columns <code>name</code>, <code>accessible</code>, <code>wishes</code> and{" "}
        <code>party</code>. Only the name is needed. Separate wishes with a semicolon, such as{" "}
        <code>quiet; near food</code>. Use first names or nicknames, not personal details.
      </p>
      <input
        id={inputId}
        type="file"
        accept=".csv,text/csv,text/plain"
        aria-label="Guest list file"
        className="mt-3 block w-full text-sm text-transparent file:mr-3 file:min-h-9 file:rounded-full file:border file:border-control file:bg-surface file:px-3.5 file:font-medium file:text-ink"
        onChange={async ({ target }) => {
          const [file] = target.files ?? [];
          setFound(file ? parseGuestCsv(await file.text()) : null);
          // The same file can then be picked again after fixing it.
          target.value = "";
        }}
      />
      {found && (
        <div role="status" className="mt-3 space-y-2">
          <p>{describeImport(plan, found)}</p>
          {found.problems.length > 0 && (
            <ul className="max-h-32 list-disc space-y-1 overflow-y-auto pl-4 text-muted">
              {found.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={found.guests.length === 0}
              className={SMALL_PRIMARY_BUTTON}
              onClick={() => {
                edit((next) => importGuests(next, found.guests));
                setFound(null);
              }}
            >
              Add them
            </button>
            <button type="button" className={SMALL_BUTTON} onClick={() => setFound(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
