"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

import { EventDetailsForm } from "@/features/events/event-details-form";
import { GuestSettings } from "@/features/guests/guest-settings";
import { GuestsPanel } from "@/features/guests/guests-panel";
import { markSimulation } from "@/features/simulate/marks";
import { ResultPanel } from "@/features/simulate/result-panel";
import { ScenarioPanel } from "@/features/simulate/scenario-panel";
import { useSimulation, type Found } from "@/features/simulate/use-simulation";
import type { EventSummaryDTO, OptionDTO, PlacementDTO } from "@/lib/api/generated";
import { count } from "@/shared/text";

import { AddPanel } from "./add-panel";
import { placementOf, moveTo } from "./catalog";
import { findFreeSpot, findWallSpot, footprint } from "./footprint";
import { checkHall } from "./hall-checks";
import { HallDetails } from "./hall-details";
import { HallView, Legend } from "./hall-view";
import { ItemSettings } from "./item-settings";
import { ItemsPanel } from "./items-panel";
import {
  addObject,
  belongsInWall,
  copyObject,
  exists,
  findObject,
  isObject,
  moveObject,
  placeObject,
  remove,
  type Edit,
  type NewObject,
  type ObjectKind,
  type ObjectRef,
  type Plan,
  type Selection,
} from "./plan";
import { CHAIR_DEPTH } from "./table-seats";

type StudioProps = {
  event: EventSummaryDTO;
  plan: Plan;
  /** Leave out for a published hall, which no longer changes. */
  draft?: { edit: Edit; settle: () => void; undo: () => void; redo: () => void };
  /** Saves first if needed. Resolves to false if that failed. */
  beforeSolve?: () => Promise<boolean>;
  onAccept: (found: Found, option: OptionDTO) => Promise<void>;
  isAccepting?: boolean;
  acceptError?: Error | null;
  /** Undo, save state and publishing. */
  actions: ReactNode;
  notice?: ReactNode;
};

type Mode = "design" | "simulate";
type Tab = "add" | "items" | "guests";
const VIEW_TAB_LABEL = { items: "In the hall", guests: "Guests" };
const TAB_LABEL: Record<Tab, string> = { add: "Add", ...VIEW_TAB_LABEL };

const noEdit: Edit = () => {};

/** The event page: what can be added, the hall, and settings for what is selected. */
export function Studio({
  event,
  plan,
  draft,
  beforeSolve,
  onAccept,
  isAccepting = false,
  acceptError = null,
  actions,
  notice,
}: StudioProps) {
  const [mode, setMode] = useState<Mode>("design");
  const [tab, setTab] = useState<Tab>(draft ? "add" : "items");
  const [picked, setPicked] = useState<Selection | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const simulation = useSimulation(event.eventId, plan.snapshot, event.headRevision);
  const isSimulating = mode === "simulate";
  const shown = isSimulating ? { ...plan, snapshot: simulation.shown } : plan;
  const selected = picked && exists(shown, picked) ? picked : null;
  const edit = draft && !isSimulating ? draft.edit : undefined;

  function select(next: Selection | null) {
    draft?.settle();
    setPicked(next);
    if (next?.kind === "guest") setTab("guests");
  }

  function add(object: NewObject, spot?: { x: number; z: number }) {
    if (!edit) return;
    const start = spot ?? findSpot(plan, object.kind, placementOf(object), isWallObject(object));
    const added = addObject(plan, moveTo(object, start));
    // Goes through the same rules as a drag, so doors end up in a wall.
    const next = moveObject(added.plan, added.ref, start);
    edit(() => next);
    setPicked(added.ref);
  }

  function copy(ref: ObjectRef) {
    const object = findObject(plan, ref);
    if (!edit || !object) return;
    const { x, z, width } = object.placement;
    const type = plan.layout.structures.find((item) => item.structureId === ref.id)?.type;
    const isInWall = ref.kind === "structure" && type !== undefined && belongsInWall(type);
    const spot = findSpot(plan, ref.kind, object.placement, isInWall, { x: x + width / 2, z });
    const copied = copyObject(plan, ref, spot);
    if (!copied) return;
    // Goes through the same rules as a drag, so doors end up in a wall.
    const next = moveObject(copied.plan, copied.ref, spot);
    edit(() => next);
    setPicked(copied.ref);
  }

  function handleKeys(keys: KeyboardEvent<HTMLDivElement>) {
    const target = keys.target as HTMLElement;
    if (target.closest("input, select, textarea")) return;
    const command = keys.metaKey || keys.ctrlKey;
    const done = () => keys.preventDefault();
    if (edit && draft && command && keys.key.toLowerCase() === "z") {
      (keys.shiftKey ? draft.redo : draft.undo)();
      return done();
    }
    if (keys.key === "Escape") return select(null);
    // The rest acts on the selection, so it needs the hall to have focus.
    if (!edit || !selected || !target.closest("[data-hall-keys]")) return;
    if (keys.key === "Delete" || keys.key === "Backspace") {
      edit((next) => remove(next, selected));
      return done();
    }
    if (!isObject(selected)) return;
    if (command && keys.key.toLowerCase() === "d") {
      copy(selected);
      return done();
    }
    const step = keys.shiftKey ? 1 : 0.1;
    const [dx, dz] =
      { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[
        keys.key
      ] ?? [];
    const placement = findObject(plan, selected)?.placement;
    if (!placement) return;
    if (dx !== undefined && dz !== undefined) {
      edit(
        (next) => moveObject(next, selected, { x: placement.x + dx, z: placement.z + dz }),
        `${selected.id} nudge`,
      );
      done();
    } else if (keys.key === "[" || keys.key === "]") {
      const rotationY = placement.rotationY + (keys.key === "[" ? 15 : -15);
      edit((next) => placeObject(next, selected, { rotationY }), `${selected.id} nudge`);
      done();
    }
  }

  async function solve() {
    setIsPreparing(true);
    const isReady = beforeSolve ? await beforeSolve() : true;
    setIsPreparing(false);
    if (isReady) simulation.solve();
  }

  const marks = isSimulating ? markSimulation(simulation, plan.snapshot) : null;

  return (
    <div
      onKeyDown={handleKeys}
      className="flex flex-col lg:h-[calc(100dvh-4.3125rem)] lg:overflow-hidden"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-2">
        <Segments
          label="Mode"
          value={mode}
          options={{ design: draft ? "Design" : "View", simulate: "Simulate" }}
          onChange={(next) => {
            select(null);
            setMode(next);
          }}
        />
        {actions}
      </div>
      {notice}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[16rem_minmax(0,1fr)_20rem]">
        <aside
          aria-label={isSimulating ? "Scenarios" : "Hall and guests"}
          className="order-3 border-line p-4 max-lg:border-t lg:order-none lg:overflow-y-auto lg:border-r"
        >
          {isSimulating ? (
            <ScenarioPanel
              snapshot={plan.snapshot}
              simulation={{ ...simulation, isSolving: simulation.isSolving || isPreparing }}
              onSolve={() => void solve()}
            />
          ) : (
            <>
              <Segments
                label="Lists"
                value={tab}
                options={draft ? TAB_LABEL : VIEW_TAB_LABEL}
                onChange={setTab}
              />
              <div className="mt-4">
                {tab === "add" && <AddPanel plan={plan} onAdd={({ object }) => add(object)} />}
                {tab === "items" && <ItemsPanel plan={plan} selected={selected} onSelect={select} />}
                {tab === "guests" && (
                  <GuestsPanel plan={plan} selected={selected} onSelect={select} edit={edit} />
                )}
              </div>
            </>
          )}
        </aside>

        <div className="relative h-[60dvh] min-h-80 overflow-hidden bg-surface lg:h-auto lg:min-h-0">
          <HallView
            layout={shown.layout}
            snapshot={shown.snapshot}
            selected={selected}
            onSelect={select}
            editor={edit && draft ? { edit, settle: draft.settle, add } : undefined}
            seatMarks={marks?.seats}
            guestMarks={marks?.guests}
            legend={marks && marks.legend.length > 0 ? <Legend items={marks.legend} /> : undefined}
          />
        </div>

        <aside
          aria-label={isSimulating ? "Plans" : "Settings"}
          className="order-2 border-line p-4 max-lg:border-t lg:order-none lg:overflow-y-auto lg:border-l"
        >
          {isSimulating ? (
            <ResultPanel
              simulation={{ ...simulation, isSolving: simulation.isSolving || isPreparing }}
              onAccept={(found, option) =>
                // A failure is shown through `acceptError`, and the plans stay.
                void onAccept(found, option).then(simulation.clear, () => {})
              }
              isAccepting={isAccepting}
              acceptError={acceptError}
            />
          ) : (
            // Disabled turns every field inside off at once.
            <fieldset disabled={!edit} className="min-w-0 space-y-6">
              {selected === null && (
                <>
                  {edit && <Warnings plan={plan} onSelect={select} />}
                  {edit && <EventDetailsForm plan={plan} edit={edit} />}
                  {!edit && plan.info.description && (
                    <p className="whitespace-pre-line wrap-anywhere">{plan.info.description}</p>
                  )}
                  <HallDetails layout={plan.layout} snapshot={plan.snapshot} />
                </>
              )}
              {selected?.kind === "guest" && (
                <GuestSettings plan={plan} guestId={selected.id} edit={edit ?? noEdit} />
              )}
              {selected !== null && selected.kind !== "guest" && (
                <ItemSettings
                  plan={plan}
                  selected={selected}
                  edit={edit ?? noEdit}
                  onSelect={select}
                  onCopy={copy}
                  onRemove={(ref) => edit?.((next) => remove(next, ref))}
                />
              )}
            </fieldset>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Where something new fits: a free place on the floor, or on a wall for a door. */
function findSpot(
  plan: Plan,
  kind: ObjectKind,
  placement: PlacementDTO,
  isInWall: boolean,
  near?: { x: number; z: number },
) {
  if (isInWall) return findWallSpot(plan, placement.width, near);
  // Areas lie under everything else, so they need no free space.
  if (kind === "zone") return near ?? { x: 0, z: 0 };
  return findFreeSpot(plan, footprint(placement, kind === "table" ? CHAIR_DEPTH : 0), near);
}

const isWallObject = (object: NewObject) =>
  object.kind === "structure" && belongsInWall(object.structure.type);

type SegmentsProps<T extends string> = {
  label: string;
  value: T;
  /** May leave out choices that do not apply. */
  options: Partial<Record<T, string>>;
  onChange: (value: T) => void;
};

function Segments<T extends string>({ label, value, options, onChange }: SegmentsProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-control p-0.5">
      {(Object.keys(options) as T[]).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === value}
          onClick={() => onChange(name)}
          className="min-h-8 rounded-full px-3 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-on-primary"
        >
          {options[name]}
        </button>
      ))}
    </div>
  );
}

function Warnings({ plan, onSelect }: { plan: Plan; onSelect: (ref: Selection) => void }) {
  const warnings = checkHall(plan);
  if (warnings.length === 0) return null;
  return (
    <details open className="rounded-xl border border-glow/70 bg-glow/10 p-3 text-sm">
      <summary className="cursor-pointer font-medium">
        {count(warnings.length, "thing")} to check
      </summary>
      <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
        {warnings.map(({ id, message, ref }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelect(ref)}
              className="text-left underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
            >
              {message}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
