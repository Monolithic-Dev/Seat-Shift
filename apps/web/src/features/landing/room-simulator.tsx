"use client";

import { useState } from "react";

import { PRIMARY_BUTTON } from "@/shared/ui/button-styles";

import { Key } from "./key";
import type { RoomLayout, RoomSettings } from "./room-layout";
import { RoomPlan } from "./room-plan";
import { simulate, type ScenarioId, type Simulation } from "./room-simulation";
import { SECTION_HEADING } from "./section-styles";

/** A group of seats is a table, or a row in a room without tables. */
type Group = "table" | "row";

const SCENARIOS: { id: ScenarioId; name: (group: Group) => string }[] = [
  { id: "no-shows", name: () => "Some guests don't come" },
  { id: "extra-guests", name: () => "More guests arrive" },
  { id: "lost-table", name: (group) => `A ${group} can't be used` },
];

type RoomSimulatorProps = { room: RoomSettings; layout: RoomLayout };

/** Tries problems on the room from the planner, then optimizes the seats. */
export function RoomSimulator({ room, layout }: RoomSimulatorProps) {
  const [scenario, setScenario] = useState<ScenarioId>("lost-table");
  const [optimized, setOptimized] = useState(false);
  const group: Group = layout.tables.length > 0 ? "table" : "row";
  const simulation = simulate(layout, scenario, optimized);
  const summary = describe(simulation, scenario, optimized, group);

  return (
    <section id="simulate" className="scroll-mt-4">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:py-28 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
        <div className="max-lg:order-last">
          <RoomPlan
            layout={layout}
            width={room.width}
            length={room.length}
            seatStates={simulation.seats}
            label={`Room plan after the simulation. ${summary}`}
          />
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
            <Key className="bg-ink/75">Seated</Key>
            <Key className="bg-glow">New seat</Key>
            <Key className="border-2 border-control">Empty</Key>
            <Key className="border-2 border-line">Not in use</Key>
          </ul>
        </div>

        <div>
          <h2 className={SECTION_HEADING}>Simulate the day before it happens</h2>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-muted">
            Fill the room you just set up, try a problem on it, then optimize
            the seats and compare.
          </p>

          <fieldset className="mt-8">
            <legend className="text-sm text-muted">What happens?</legend>
            <div className="mt-2 divide-y divide-line border-y border-line">
              {SCENARIOS.map(({ id, name }) => (
                <label
                  key={id}
                  className="flex min-h-13 cursor-pointer items-center gap-3 font-medium"
                >
                  <input
                    type="radio"
                    name="scenario"
                    value={id}
                    checked={scenario === id}
                    onChange={() => {
                      setScenario(id);
                      setOptimized(false);
                    }}
                    className="size-5 accent-primary"
                  />
                  {name(group)}
                </label>
              ))}
            </div>
          </fieldset>

          <p aria-live="polite" className="mt-6 min-h-14 text-lg leading-7">
            {summary}
          </p>
          <button
            type="button"
            onClick={() => setOptimized(!optimized)}
            className={`mt-4 min-w-44 ${PRIMARY_BUTTON}`}
          >
            {optimized ? "Undo" : "Optimize seats"}
          </button>
        </div>
      </div>
    </section>
  );
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function describe(
  { seats, waiting, moved, freed }: Simulation,
  scenario: ScenarioId,
  optimized: boolean,
  group: Group,
): string {
  const empty = seats.filter((state) => state === "empty").length;

  if (!optimized) {
    return scenario === "no-shows"
      ? `${plural(empty, "seat")} ${empty === 1 ? "is" : "are"} empty, scattered around the room.`
      : `${plural(waiting, "guest")} ${waiting === 1 ? "has" : "have"} no seat.`;
  }
  if (scenario === "no-shows") {
    return freed === 0
      ? `There are too few empty seats to free a whole ${group}, so nobody moves.`
      : `${plural(moved, "guest")} moved to fill the gaps, which frees ${plural(freed, group)}.`;
  }
  return waiting > 0
    ? `The room is full and ${plural(waiting, "guest")} still ${waiting === 1 ? "needs" : "need"} a seat. Try a bigger room.`
    : `${plural(moved, "guest")} got a new seat. Everyone else stayed where they were.`;
}
