import { SEATS_PER_TABLE, seatPosition, TABLE_CENTERS } from "./seating";
import type { SeatingDemoState } from "./use-seating-demo";

const SEAT_COUNT = TABLE_CENTERS.length * SEATS_PER_TABLE;
const SEATS = Array.from({ length: SEAT_COUNT }, (_, seat) => seat);

/** The demo room from above. It shares the 3D room's coordinates. */
export function FloorPlan({ state }: { state: SeatingDemoState }) {
  const { plan, selected, result } = state;
  const guests = plan
    .flatMap((guest, seat) => (guest ? [{ guest, seat }] : []))
    // A stable order keeps each guest's element, so a move animates.
    .sort((a, b) => a.guest.localeCompare(b.guest));

  return (
    <svg
      viewBox="-5.7 -4.9 11.4 9.8"
      role="img"
      aria-label={`Floor plan: five tables of six. ${selected[0]} is at table ${tableLabel(plan.indexOf(selected[0]))} and ${selected[1]} is at table ${tableLabel(plan.indexOf(selected[1]))}.`}
      className="h-auto w-full"
    >
      {TABLE_CENTERS.map(([x, z], table) => (
        <g key={table}>
          <circle cx={x} cy={z} r="0.92" className="fill-surface stroke-line" strokeWidth="0.04" />
          <text
            x={x}
            y={z}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-muted text-[0.42px] font-medium"
          >
            {table + 1}
          </text>
        </g>
      ))}
      {SEATS.map((seat) => {
        const { x, z } = seatPosition(seat);
        return (
          <circle
            key={seat}
            cx={x}
            cy={z}
            r="0.4"
            className="fill-none stroke-control"
            strokeWidth="0.03"
            strokeDasharray="0.1 0.09"
          />
        );
      })}
      {guests.map(({ guest, seat }) => {
        const { x, z } = seatPosition(seat);
        const isSelected = selected.includes(guest);
        const hasMoved = result?.moved.includes(guest);
        return (
          <g
            key={guest}
            style={{ transform: `translate(${x}px, ${z}px)` }}
            className="transition-transform duration-1000 ease-in-out"
          >
            <circle
              r="0.42"
              className={`transition-colors duration-500 ${
                isSelected
                  ? "fill-together"
                  : hasMoved
                    ? "fill-glow"
                    : "fill-ink/75"
              }`}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              className={`text-[0.27px] font-semibold ${
                hasMoved && !isSelected ? "fill-[#2a1705]" : "fill-page"
              }`}
            >
              {guest.slice(0, 2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function tableLabel(seat: number): number {
  return Math.floor(seat / SEATS_PER_TABLE) + 1;
}
