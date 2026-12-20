import type { HallDTO, PlacementDTO } from "@/lib/api/generated";

import { CHAIR_DEPTH } from "./table-seats";
import { belongsInWall, type Plan, type Selection } from "./plan";

/** The floor an object covers, which can be turned to any angle. */
export type Footprint = {
  ref: Selection;
  label: string;
  x: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  /** Degrees. */
  turn: number;
  /** A circle of radius `halfWidth`. */
  round?: boolean;
};

/** Objects may touch. Only a real overlap counts. */
const TOLERANCE = 0.01;

export function footprint(
  placement: PlacementDTO,
  margin = 0,
): Omit<Footprint, "ref" | "label"> {
  return {
    x: placement.x,
    z: placement.z,
    halfWidth: placement.width / 2 + margin,
    halfDepth: placement.depth / 2 + margin,
    turn: placement.rotationY,
  };
}

/** Everything that stands in the way of something else, with room for chairs. */
export function listObstacles({ snapshot, layout }: Plan): Footprint[] {
  const labels = new Map(snapshot.tables.map((t) => [t.tableId, t.label]));
  return [
    ...layout.tables.map(({ tableId, shape, placement }) => ({
      ref: { kind: "table" as const, id: tableId },
      label: labels.get(tableId) ?? tableId,
      round: shape === "ROUND",
      ...footprint(placement, shape === "ROW" ? 0 : CHAIR_DEPTH),
    })),
    ...layout.structures
      .filter(({ type }) => !belongsInWall(type) && type !== "WALKWAY")
      .map(({ structureId, label, placement }) => ({
        ref: { kind: "structure" as const, id: structureId },
        label,
        ...footprint(placement),
      })),
    ...layout.services.map(({ serviceId, label, placement }) => ({
      ref: { kind: "service" as const, id: serviceId },
      label,
      ...footprint(placement),
    })),
  ];
}

type Shape = Omit<Footprint, "ref" | "label">;
type Point = [x: number, z: number];

function axes({ turn }: Shape): Point[] {
  const angle = (turn * Math.PI) / 180;
  return [
    [Math.cos(angle), -Math.sin(angle)],
    [Math.sin(angle), Math.cos(angle)],
  ];
}

function corners(shape: Shape): Point[] {
  const [along, across] = axes(shape);
  return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [
    shape.x + along[0] * a * shape.halfWidth + across[0] * b * shape.halfDepth,
    shape.z + along[1] * a * shape.halfWidth + across[1] * b * shape.halfDepth,
  ]);
}

/** How far a shape reaches along a direction. */
function span(shape: Shape, [x, z]: Point): [number, number] {
  if (shape.round) {
    const middle = shape.x * x + shape.z * z;
    return [middle - shape.halfWidth, middle + shape.halfWidth];
  }
  const along = corners(shape).map((corner) => corner[0] * x + corner[1] * z);
  return [Math.min(...along), Math.max(...along)];
}

/** Two shapes are apart when some direction has a gap between them. */
export function overlaps(a: Shape, b: Shape): boolean {
  const between: Point = [b.x - a.x, b.z - a.z];
  const distance = Math.hypot(...between);
  if (a.round && b.round) return distance < a.halfWidth + b.halfWidth - TOLERANCE;

  const directions = [...axes(a), ...axes(b)];
  // The gap beside a circle points from its centre to the nearest corner.
  for (const [circle, box] of [[a, b], [b, a]]) {
    if (!circle.round) continue;
    const [x, z] = corners(box).reduce((near, corner) =>
      Math.hypot(corner[0] - circle.x, corner[1] - circle.z) <
      Math.hypot(near[0] - circle.x, near[1] - circle.z) ? corner : near,
    );
    const reach = Math.hypot(x - circle.x, z - circle.z) || 1;
    directions.push([(x - circle.x) / reach, (z - circle.z) / reach]);
  }
  return directions.every((direction) => {
    const [aFrom, aTo] = span(a, direction);
    const [bFrom, bTo] = span(b, direction);
    return Math.min(aTo, bTo) - Math.max(aFrom, bFrom) > TOLERANCE;
  });
}

export function isInside({ width, depth }: HallDTO, shape: Shape): boolean {
  const [left, right] = span(shape, [1, 0]);
  const [top, bottom] = span(shape, [0, 1]);
  return (
    Math.min(left + width / 2, width / 2 - right) > -TOLERANCE &&
    Math.min(top + depth / 2, depth / 2 - bottom) > -TOLERANCE
  );
}

const STEP = 0.5;

/** The nearest place where a shape fits, or the wanted place if there is none. */
export function findFreeSpot(
  plan: Plan,
  size: Shape,
  near: { x: number; z: number } = { x: 0, z: 0 },
): { x: number; z: number } {
  const { hall } = plan.layout;
  const obstacles = [...listObstacles(plan), ...listExits(plan)];
  const spots: { x: number; z: number; gap: number }[] = [];
  for (let x = -hall.width / 2; x <= hall.width / 2; x += STEP) {
    for (let z = -hall.depth / 2; z <= hall.depth / 2; z += STEP) {
      spots.push({ x, z, gap: Math.hypot(x - near.x, z - near.z) });
    }
  }
  const free = [{ ...near, gap: 0 }, ...spots.sort((a, b) => a.gap - b.gap)].find(
    ({ x, z }) => {
      const shape = { ...size, x, z };
      return isInside(hall, shape) && !obstacles.some((item) => overlaps(shape, item));
    },
  );
  return { x: free?.x ?? near.x, z: free?.z ?? near.z };
}

/** A free stretch of wall for a door or a window, starting with the one nearest. */
export function findWallSpot(
  plan: Plan,
  width: number,
  near: { x: number; z: number } = { x: 0, z: plan.layout.hall.depth / 2 },
): { x: number; z: number } {
  const { hall, structures } = plan.layout;
  const [halfWidth, halfDepth] = [hall.width / 2, hall.depth / 2];
  const taken = structures.filter(({ type }) => belongsInWall(type));
  const spots: { x: number; z: number }[] = [];
  const reach = (length: number) => Math.floor((length - width / 2) / STEP) * STEP;
  for (let x = -reach(halfWidth); x <= reach(halfWidth); x += STEP) {
    spots.push({ x, z: halfDepth }, { x, z: -halfDepth });
  }
  for (let z = -reach(halfDepth); z <= reach(halfDepth); z += STEP) {
    spots.push({ x: halfWidth, z }, { x: -halfWidth, z });
  }
  const gap = (spot: { x: number; z: number }) => Math.hypot(spot.x - near.x, spot.z - near.z);
  return (
    spots
      .sort((a, b) => gap(a) - gap(b))
      .find((spot) =>
        taken.every(
          ({ placement }) =>
            Math.hypot(placement.x - spot.x, placement.z - spot.z) >= (placement.width + width) / 2,
        ),
      ) ?? near
  );
}

/** How much floor has to stay free in front of a way out, in metres. */
const EXIT_CLEARANCE = 1.2;

/** The floor in front of every entrance and exit. */
export function listExits({ layout }: Plan): Footprint[] {
  return layout.structures
    .filter(({ type }) => type === "ENTRANCE" || type === "EMERGENCY_EXIT")
    .map(({ structureId, label, placement }) => ({
      ref: { kind: "structure" as const, id: structureId },
      label,
      ...footprint(placement),
      halfDepth: EXIT_CLEARANCE,
    }));
}
