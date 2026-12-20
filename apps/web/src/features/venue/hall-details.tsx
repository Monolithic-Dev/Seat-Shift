import type { ReactNode } from "react";

import type {
  EnvironmentDTO,
  Level,
  Noise,
  SnapshotDTO,
  StageView,
  Temperature,
  VenueLayoutDTO,
} from "@/lib/api/generated";

type HallDetailsProps = { layout: VenueLayoutDTO; snapshot: SnapshotDTO };

/** Says in text what the 3D view shows, and what it cannot. */
export function HallDetails({ layout, snapshot }: HallDetailsProps) {
  const { hall, structures, services, zones } = layout;
  const { tables, seats, guests, assignments } = snapshot;
  const numbers = [
    ["Hall", `${hall.width} × ${hall.depth} m, ${hall.height} m high`],
    ["Tables", tables.length],
    ["Seats", seats.length],
    ["Accessible seats", seats.filter((seat) => seat.accessible).length],
    ["Seated guests", `${assignments.length} of ${guests.length}`],
  ];

  return (
    <div className="mt-6 space-y-6 text-sm">
      <dl className="divide-y divide-line border-y border-line">
        {numbers.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{name}</dt>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Group title="Conditions">
        <li>
          <span className="text-muted">Whole hall: </span>
          {describeEnvironment(hall.environment)}
        </li>
        {zones.map(({ zoneId, label, environment, access }) => (
          <li key={zoneId}>
            <span className="text-muted">{label}: </span>
            {describeEnvironment(environment)}
            {access === "STAFF_ONLY" && " (staff only)"}
          </li>
        ))}
      </Group>
      <Group title="Services">
        {services.map(({ serviceId, label, capacity, open }) => (
          <li key={serviceId}>
            {label}
            <span className="text-muted">
              {` · ${open ? `up to ${capacity} people` : "closed"}`}
            </span>
          </li>
        ))}
      </Group>
      <Group title="Stage, floor and doors">
        {structures.map(({ structureId, label }) => (
          <li key={structureId}>{label}</li>
        ))}
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  if (children.flat().length === 0) return null;
  return (
    <section>
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-2 space-y-1.5">{children}</ul>
    </section>
  );
}

const TEMPERATURE: Record<Temperature, string> = {
  COLD: "cold",
  NEUTRAL: "comfortable temperature",
  WARM: "warm",
};
const LEVEL: Record<Level, string> = { LOW: "low", MEDIUM: "medium", HIGH: "high" };
const NOISE: Record<Noise, string> = {
  QUIET: "quiet",
  MODERATE: "some noise",
  LOUD: "loud",
};
const STAGE_VIEW: Record<StageView, string> = {
  GOOD: "good",
  MODERATE: "fair",
  POOR: "poor",
};

function describeEnvironment(environment: EnvironmentDTO): string {
  const { temperature, draught, noise, stageView, crowd } = environment;
  const parts = [
    temperature && TEMPERATURE[temperature],
    noise && NOISE[noise],
    draught && `${LEVEL[draught]} draught`,
    crowd && `${LEVEL[crowd]} crowding`,
    stageView && `${STAGE_VIEW[stageView]} stage view`,
  ].filter(Boolean);
  return parts.join(", ") || "same as the hall";
}
