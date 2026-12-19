"use client";

import { useId } from "react";

import {
  layoutRoom,
  ROOM_LENGTH,
  ROOM_WIDTH,
  TEMPLATES,
  type RoomLayout,
  type RoomSettings,
  type TemplateId,
} from "./room-layout";
import { RoomPlan } from "./room-plan";
import { SECTION_HEADING } from "./section-styles";

const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
/** Rooms up to this size share one scale, so a change of size shows. */
const PLAN_FRAME = { width: 19, length: 13 };

const PREVIEWS = TEMPLATE_IDS.map((id) => {
  const { name, detail, defaults } = TEMPLATES[id];
  return {
    id,
    name,
    detail,
    ...defaults,
    layout: layoutRoom({ template: id, ...defaults }),
  };
});

type RoomPlannerProps = {
  room: RoomSettings;
  layout: RoomLayout;
  onChange: (room: RoomSettings) => void;
};

/** Pick a template, or set the room and table sizes. */
export function RoomPlanner({ room, layout, onChange }: RoomPlannerProps) {
  const { size, defaults } = TEMPLATES[room.template];
  const isCustom =
    room.width !== defaults.width ||
    room.length !== defaults.length ||
    room.size !== defaults.size;

  return (
    <section
      id="room"
      className="scroll-mt-4 border-y border-line bg-surface transition-colors duration-600"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <h2 className={`${SECTION_HEADING} max-w-[20ch]`}>
          Start from a template, or set your own sizes
        </h2>

        <fieldset className="mt-10">
          <legend className="sr-only">Template</legend>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {PREVIEWS.map(({ id, name, detail, width, length, layout }) => (
              <label
                key={id}
                className="group flex cursor-pointer flex-col justify-between gap-4 rounded-2xl border border-line p-4 transition-colors duration-200 hover:border-control has-checked:border-primary has-checked:bg-primary/8 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-(--focus)"
              >
                <input
                  type="radio"
                  name="template"
                  value={id}
                  checked={room.template === id}
                  onChange={() =>
                    onChange({ template: id, ...TEMPLATES[id].defaults })
                  }
                  className="sr-only"
                />
                <span className="transition-transform duration-300 group-hover:-translate-y-1">
                  <RoomPlan
                    layout={layout}
                    width={width}
                    length={length}
                    frame={{ width: 16, length: 12 }}
                  />
                </span>
                <span>
                  <span className="block font-display text-lg font-semibold">
                    {name}
                  </span>
                  <span className="block text-sm text-muted">{detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16">
          <div className="space-y-7">
            <SizeSlider
              label="Room width"
              value={room.width}
              {...ROOM_WIDTH}
              onChange={(width) => onChange({ ...room, width })}
            />
            <SizeSlider
              label="Room length"
              value={room.length}
              {...ROOM_LENGTH}
              onChange={(length) => onChange({ ...room, length })}
            />
            <SizeSlider
              {...size}
              value={room.size}
              onChange={(value) => onChange({ ...room, size: value })}
            />
            <div className="border-t border-line pt-5">
              <output className="block">
                <span className="block font-display text-5xl font-bold tracking-tight tabular-nums">
                  {layout.seats.length} seats
                </span>
                <span className="mt-1 block text-muted">
                  {describeLayout(layout)}
                </span>
              </output>
              <button
                type="button"
                disabled={!isCustom}
                onClick={() =>
                  onChange({ template: room.template, ...defaults })
                }
                className="mt-2 -ml-3 min-h-11 rounded-full px-3 text-sm font-medium transition-opacity hover:bg-ink/8 disabled:opacity-0"
              >
                Back to template sizes
              </button>
            </div>
          </div>

          <div key={room.template} className="animate-fade">
            <RoomPlan
              layout={layout}
              width={room.width}
              length={room.length}
              frame={{
                width: Math.max(PLAN_FRAME.width, room.width),
                length: Math.max(PLAN_FRAME.length, room.length),
              }}
              label={`Room plan: ${room.width} by ${room.length} metres, ${layout.seats.length} seats`}
              showSize
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function describeLayout({ tables, seats }: RoomLayout): string {
  if (tables.length === 0) return "in rows, with an aisle down the middle";
  const perTable = seats.length / tables.length;
  return `${tables.length} ${tables.length === 1 ? "table" : "tables"} of ${perTable}`;
}

type SizeSliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function SizeSlider({ label, value, onChange, ...range }: SizeSliderProps) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span aria-hidden="true" className="text-muted tabular-nums">
          {value} m
        </span>
      </div>
      <input
        id={id}
        type="range"
        value={value}
        aria-valuetext={`${value} metres`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="mt-1 block h-11 w-full cursor-pointer accent-primary"
        {...range}
      />
    </div>
  );
}
