import type {
  EnvironmentDTO,
  Level,
  Noise,
  PlacementDTO,
  ServiceType,
  SnapshotDTO,
  StageView,
  Temperature,
  VenueLayoutDTO,
  Wish,
} from "@/lib/api/generated";

import { placeSeats } from "./table-seats";

export type Condition = keyof EnvironmentDTO;

/** The names and values of each condition, in the order they are offered. */
export const CONDITIONS = {
  temperature: {
    label: "Temperature",
    options: { COLD: "Cool", NEUTRAL: "Comfortable", WARM: "Warm" } satisfies Record<Temperature, string>,
  },
  noise: {
    label: "Noise",
    options: { QUIET: "Quiet", MODERATE: "Some noise", LOUD: "Loud" } satisfies Record<Noise, string>,
  },
  stageView: {
    label: "View of the stage",
    options: { GOOD: "Good", MODERATE: "Fair", POOR: "Poor" } satisfies Record<StageView, string>,
  },
  draught: {
    label: "Draught",
    options: { LOW: "Low", MEDIUM: "Medium", HIGH: "High" } satisfies Record<Level, string>,
  },
  crowd: {
    label: "Crowding",
    options: { LOW: "Low", MEDIUM: "Medium", HIGH: "High" } satisfies Record<Level, string>,
  },
} as const;

export const CONDITION_NAMES = Object.keys(CONDITIONS) as Condition[];

export const WISH_LABEL: Record<Wish, string> = {
  WARM: "Somewhere warm",
  COOL: "Somewhere cool",
  QUIET: "Somewhere quiet",
  NO_DRAUGHT: "Away from draughts",
  LESS_CROWDED: "Away from crowds",
  GOOD_VIEW: "A good view of the stage",
  NEAR_FOOD: "Near the food",
  NEAR_DRINKS: "Near the drinks",
  NEAR_RESTROOM: "Near a restroom",
};
export const WISHES = Object.keys(WISH_LABEL) as Wish[];
export const MAX_WISHES = 5;

/** From pleasant to unpleasant, so each condition's values can share colours. */
export const CONDITION_COLOR: Record<string, string> = {
  COLD: "#4a90d9",
  NEUTRAL: "#7fb89f",
  WARM: "#e5813a",
  QUIET: "#4f9d86",
  MODERATE: "#e0b54b",
  LOUD: "#cf5440",
  GOOD: "#4f9d86",
  POOR: "#cf5440",
  LOW: "#4f9d86",
  MEDIUM: "#e0b54b",
  HIGH: "#cf5440",
};

const area = ({ width, depth }: PlacementDTO) => width * depth;

/** Metres from a point to the edge of an object, or 0 inside it. */
function distance(placement: PlacementDTO, x: number, z: number): number {
  const turn = (placement.rotationY * Math.PI) / 180;
  const [dx, dz] = [x - placement.x, z - placement.z];
  const along = dx * Math.cos(turn) - dz * Math.sin(turn);
  const across = dx * Math.sin(turn) + dz * Math.cos(turn);
  return Math.hypot(
    Math.max(0, Math.abs(along) - placement.width / 2),
    Math.max(0, Math.abs(across) - placement.depth / 2),
  );
}

/** The API scores wishes the same way, in `domain/wishes.py`. Change both. */
const NEAR_METRES = 6;
const NEAR_SERVICES: Partial<Record<Wish, ServiceType[]>> = {
  NEAR_FOOD: ["BUFFET", "CATERING"],
  NEAR_DRINKS: ["BEVERAGE"],
  NEAR_RESTROOM: ["RESTROOM"],
};
const COMFORTS: Partial<Record<Wish, [Condition, string]>> = {
  WARM: ["temperature", "WARM"],
  COOL: ["temperature", "COLD"],
  QUIET: ["noise", "QUIET"],
  NO_DRAUGHT: ["draught", "LOW"],
  LESS_CROWDED: ["crowd", "LOW"],
  GOOD_VIEW: ["stageView", "GOOD"],
};

export type SeatComfort = { environment: EnvironmentDTO; wishes: Set<Wish> };

/**
 * What it is like at each seat. A seat takes each condition from itself, then
 * its table, then the smallest area around it, then the hall.
 */
export function describeSeats(
  layout: VenueLayoutDTO,
  snapshot: SnapshotDTO,
): Map<string, SeatComfort> {
  const tables = new Map(layout.tables.map((t) => [t.tableId, t.environment]));
  const places = new Map(layout.seats.map((s) => [s.seatId, s.environment]));
  const zones = [...layout.zones].sort((a, b) => area(a.placement) - area(b.placement));

  return new Map(
    placeSeats(layout, snapshot.seats).map(({ seatId, tableId, x, z }) => {
      const surroundings = [
        places.get(seatId),
        tables.get(tableId),
        ...zones.filter((zone) => distance(zone.placement, x, z) === 0).map((zone) => zone.environment),
        layout.hall.environment,
      ];
      const environment: EnvironmentDTO = Object.fromEntries(
        CONDITION_NAMES.map((name) => [
          name,
          surroundings.find((values) => values?.[name])?.[name] ?? null,
        ]),
      );
      const isNear = (types: ServiceType[]) =>
        layout.services.some(
          (service) =>
            service.open &&
            types.includes(service.type) &&
            distance(service.placement, x, z) <= NEAR_METRES,
        );
      const wishes = WISHES.filter((wish) => {
        const comfort = COMFORTS[wish];
        if (comfort) return environment[comfort[0]] === comfort[1];
        return isNear(NEAR_SERVICES[wish] ?? []);
      });
      return [seatId, { environment, wishes: new Set(wishes) }];
    }),
  );
}
