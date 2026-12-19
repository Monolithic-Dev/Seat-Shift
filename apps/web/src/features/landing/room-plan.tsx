import { memo } from "react";

import { SEAT_RADIUS, type RoomLayout } from "./room-layout";
import type { SeatState } from "./room-simulation";

const SEAT_STYLE: Record<SeatState, string> = {
  guest: "fill-ink/75 stroke-transparent",
  moved: "fill-glow stroke-transparent",
  empty: "fill-transparent stroke-control",
  closed: "fill-transparent stroke-line",
};

type RoomPlanProps = {
  layout: RoomLayout;
  width: number;
  length: number;
  /** The space to draw in. A fixed one lets the room visibly grow. */
  frame?: { width: number; length: number };
  /** Every seat counts as taken without this. */
  seatStates?: readonly SeatState[];
  /** Leave out for decoration. */
  label?: string;
  showSize?: boolean;
};

/** A room from above, drawn to scale: one unit is one metre. */
export const RoomPlan = memo(function RoomPlan({
  layout,
  width,
  length,
  frame = { width, length },
  seatStates,
  label,
  showSize = false,
}: RoomPlanProps) {
  const margin = showSize ? 1.1 : 0.15;
  const left = (width - frame.width) / 2 - margin;
  const top = (length - frame.length) / 2 - margin;

  return (
    <svg
      viewBox={`${left} ${top} ${frame.width + margin * 2} ${frame.length + margin * 2}`}
      className="block h-auto w-full"
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    >
      <rect
        width={width}
        height={length}
        rx="0.15"
        className="fill-page stroke-ink"
        strokeWidth="0.12"
      />
      {layout.hasFront && (
        <rect
          x={width * 0.25}
          y="0.45"
          width={width * 0.5}
          height="0.7"
          rx="0.1"
          className="fill-control"
        />
      )}
      {layout.tables.map((table, i) => (
        <rect
          key={i}
          x={table.x - table.width / 2}
          y={table.y - table.height / 2}
          width={table.width}
          height={table.height}
          rx={table.shape === "round" ? table.width / 2 : 0.08}
          className="fill-surface stroke-control"
          strokeWidth="0.05"
        />
      ))}
      {layout.seats.map((seat, i) => (
        <circle
          key={i}
          cx={seat.x}
          cy={seat.y}
          r={SEAT_RADIUS}
          strokeWidth="0.05"
          className={`transition-colors duration-500 ${SEAT_STYLE[seatStates?.[i] ?? "guest"]}`}
        />
      ))}
      {showSize && (
        <g className="fill-muted text-[0.55px] font-medium" textAnchor="middle">
          <text x={width / 2} y="-0.4">
            {width} m
          </text>
          <text transform={`translate(-0.4 ${length / 2}) rotate(-90)`}>
            {length} m
          </text>
        </g>
      )}
    </svg>
  );
});
