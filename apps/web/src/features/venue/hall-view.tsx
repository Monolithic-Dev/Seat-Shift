"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";

import { useTheme } from "@/features/theme/theme";
import { SMALL_BUTTON } from "@/shared/ui/button-styles";
import { SceneBoundary, supportsWebGl } from "@/shared/webgl";

import { CONDITION_COLOR, CONDITION_NAMES, CONDITIONS, type Condition } from "./conditions";
import { HallPlan } from "./hall-plan";
import type { CameraView, HallSceneProps } from "./hall-scene";

const HallScene = dynamic(() => import("./hall-scene"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-muted">Loading the hall…</p>
  ),
});

type HallViewProps = Omit<HallSceneProps, "theme" | "view" | "condition"> & {
  /** Explains the colours in use, along the bottom. */
  legend?: ReactNode;
};

/** The hall in 3D with its view controls, or from above where 3D is not available. */
export function HallView({ legend, ...scene }: HallViewProps) {
  // `null` until the browser has hydrated.
  const theme = useTheme();
  const [view, setView] = useState<CameraView>({ from: "side", id: 0 });
  const [condition, setCondition] = useState<Condition | null>(null);
  if (theme === null) return null;

  const { layout, snapshot } = scene;
  const { name, width, depth } = layout.hall;
  const label = `${name}, ${width} by ${depth} metres, with ${snapshot.tables.length} tables and ${snapshot.seats.length} seats`;
  const plan = (
    <HallPlan layout={layout} seats={snapshot.seats} label={label} className="size-full p-4" />
  );
  if (!supportsWebGl()) return plan;

  const look = (from: CameraView["from"]) => setView({ from, id: view.id + 1 });
  return (
    <SceneBoundary fallback={plan}>
      <div
        // Focus lets the arrow keys move the selected thing.
        tabIndex={0}
        role="group"
        aria-label={`${label}. Everything here can also be reached from the lists beside it.`}
        data-hall-keys
        className="size-full cursor-grab focus-visible:-outline-offset-3 active:cursor-grabbing"
      >
        <HallScene {...scene} theme={theme} view={view} condition={condition} />
      </div>
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-2 *:pointer-events-auto">
        <button type="button" className={SMALL_BUTTON} onClick={() => look("side")}>
          Whole hall
        </button>
        <button type="button" className={SMALL_BUTTON} onClick={() => look("above")}>
          From above
        </button>
        <select
          aria-label="Colour the hall by"
          value={condition ?? ""}
          onChange={({ target }) => setCondition((target.value || null) as Condition | null)}
          className="min-h-9 rounded-full border border-control bg-surface px-3 text-sm font-medium"
        >
          <option value="">No colours</option>
          {CONDITION_NAMES.map((item) => (
            <option key={item} value={item}>
              Show {CONDITIONS[item].label.toLowerCase()}
            </option>
          ))}
        </select>
      </div>
      {(condition || legend) && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-line bg-surface/92 px-3 py-2 text-sm">
          {condition ? (
            <Legend
              items={Object.entries<string>(CONDITIONS[condition].options).map(
                ([value, text]) => [CONDITION_COLOR[value], text],
              )}
            />
          ) : (
            legend
          )}
        </div>
      )}
    </SceneBoundary>
  );
}

export function Legend({ items }: { items: [color: string, text: string][] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {items.map(([color, text]) => (
        <li key={text} className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full" style={{ background: color }} />
          {text}
        </li>
      ))}
    </ul>
  );
}
