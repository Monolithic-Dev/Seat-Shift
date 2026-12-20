import type {
  PlacementDTO,
  SeatDTO,
  VenueLayoutDTO,
} from "@/lib/api/generated";

import { placeSeats } from "./table-seats";

type HallPlanProps = {
  layout: VenueLayoutDTO;
  seats: SeatDTO[];
  /** Leave out when the text beside the plan already describes it. */
  label?: string;
  className?: string;
};

const MARGIN = 0.3;

/** The hall from above, drawn to scale: one unit is one metre. */
export function HallPlan({ layout, seats, label, className }: HallPlanProps) {
  const { width, depth } = layout.hall;
  const viewBox = [
    -width / 2 - MARGIN,
    -depth / 2 - MARGIN,
    width + MARGIN * 2,
    depth + MARGIN * 2,
  ].join(" ");

  return (
    <svg
      viewBox={viewBox}
      className={className}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    >
      <rect
        x={-width / 2}
        y={-depth / 2}
        width={width}
        height={depth}
        className="fill-page stroke-control"
        strokeWidth="0.2"
      />
      {layout.structures.map(({ structureId, type, placement }) => (
        <Footprint
          key={structureId}
          placement={placement}
          className={type === "DANCE_FLOOR" ? "fill-line" : "fill-control"}
        />
      ))}
      {layout.services.map(({ serviceId, placement }) => (
        <Footprint key={serviceId} placement={placement} className="fill-glow" />
      ))}
      {layout.tables
        .filter(({ shape }) => shape !== "ROW")
        .map(({ tableId, shape, placement }) => (
          <Footprint
            key={tableId}
            placement={placement}
            round={shape === "ROUND"}
            className="fill-surface stroke-control"
          />
        ))}
      {placeSeats(layout, seats).map(({ seatId, x, z }) => (
        <circle key={seatId} cx={x} cy={z} r="0.22" className="fill-primary" />
      ))}
    </svg>
  );
}

type FootprintProps = {
  placement: PlacementDTO;
  round?: boolean;
  className: string;
};

function Footprint({ placement, round, className }: FootprintProps) {
  const { x, z, width, depth, rotationY } = placement;
  return (
    <rect
      // Seen from above, a positive turn runs counter-clockwise. SVG's is clockwise.
      transform={`translate(${x} ${z}) rotate(${-rotationY})`}
      x={-width / 2}
      y={-depth / 2}
      width={width}
      height={depth}
      rx={round ? width / 2 : 0.1}
      strokeWidth="0.08"
      className={className}
    />
  );
}
