import { round } from "./seating";

/** Lays out the landing page's room templates. All lengths are in metres. */

export type TemplateId = "banquet" | "long" | "classroom" | "theatre";

export type RoomSettings = {
  template: TemplateId;
  width: number;
  length: number;
  /** What this measures depends on the template: see `Template.size`. */
  size: number;
};

type Range = { min: number; max: number; step: number };

export type Template = {
  name: string;
  detail: string;
  defaults: Omit<RoomSettings, "template">;
  size: Range & { label: string };
};

export const ROOM_WIDTH: Range = { min: 8, max: 24, step: 0.5 };
export const ROOM_LENGTH: Range = { min: 8, max: 18, step: 0.5 };

export const TEMPLATES: Record<TemplateId, Template> = {
  banquet: {
    name: "Banquet",
    detail: "Round tables",
    defaults: { width: 16, length: 12, size: 1.5 },
    size: { label: "Table width", min: 1.2, max: 2, step: 0.1 },
  },
  long: {
    name: "Long tables",
    detail: "Shared, family style",
    defaults: { width: 15, length: 12, size: 4.2 },
    size: { label: "Table length", min: 1.8, max: 6, step: 0.3 },
  },
  classroom: {
    name: "Classroom",
    detail: "Desks facing the front",
    defaults: { width: 13, length: 11, size: 1.8 },
    size: { label: "Desk width", min: 1.2, max: 2.4, step: 0.6 },
  },
  theatre: {
    name: "Theatre",
    detail: "Rows of chairs, no tables",
    defaults: { width: 14, length: 11, size: 1 },
    size: { label: "Row spacing", min: 0.8, max: 1.4, step: 0.1 },
  },
};

type Point = { x: number; y: number };
export type RoomTable = Point & {
  shape: "round" | "rect";
  width: number;
  height: number;
};

export type RoomLayout = {
  tables: RoomTable[];
  seats: Point[];
  /** A stage or screen along the top wall. */
  hasFront: boolean;
};

export const SEAT_RADIUS = 0.22;
const WALL_GAP = 0.8;
const AISLE = 1;
/** How far a chair and its guest reach out from the table edge. */
const CHAIR_DEPTH = 0.55;
const FRONT_SPACE = 2.6;
/** Table edge for each guest. */
const ROUND_EDGE = 0.56;
const STRAIGHT_EDGE = 0.6;

export function layoutRoom(settings: RoomSettings): RoomLayout {
  switch (settings.template) {
    case "banquet":
      return layoutBanquet(settings);
    case "long":
      return layoutLongTables(settings);
    case "classroom":
      return layoutClassroom(settings);
    case "theatre":
      return layoutTheatre(settings);
  }
}

/** Centres of as many blocks as fit, spread evenly between `from` and `to`. */
function spread(from: number, to: number, block: number, gap: number): number[] {
  const space = to - from;
  // The small allowance keeps rounding errors from dropping a block that fits.
  const count = Math.floor((space + gap) / (block + gap) + 1e-9);
  if (count < 1) return [];
  const cell = space / count;
  return Array.from({ length: count }, (_, i) => round(from + cell * (i + 0.5)));
}

function seatsAlong(edge: number, perSeat: number): number {
  return Math.floor(edge / perSeat + 1e-9);
}

function layoutBanquet({ width, length, size }: RoomSettings): RoomLayout {
  const block = size + CHAIR_DEPTH * 2;
  const perTable = seatsAlong(Math.PI * size, ROUND_EDGE);
  const reach = size / 2 + CHAIR_DEPTH / 2;
  const centers = grid(
    spread(WALL_GAP, width - WALL_GAP, block, AISLE),
    spread(WALL_GAP, length - WALL_GAP, block, AISLE),
  );
  return {
    hasFront: false,
    tables: centers.map((center) => ({
      ...center,
      shape: "round",
      width: size,
      height: size,
    })),
    seats: centers.flatMap(({ x, y }) =>
      Array.from({ length: perTable }, (_, i) => {
        const angle = (i / perTable) * Math.PI * 2;
        return {
          x: round(x + Math.sin(angle) * reach),
          y: round(y - Math.cos(angle) * reach),
        };
      }),
    ),
  };
}

function layoutLongTables({ width, length, size }: RoomSettings): RoomLayout {
  const tableWidth = 0.9;
  const perSide = seatsAlong(size, STRAIGHT_EDGE);
  const reach = tableWidth / 2 + CHAIR_DEPTH / 2;
  const centers = grid(
    spread(WALL_GAP, width - WALL_GAP, tableWidth + CHAIR_DEPTH * 2, AISLE),
    spread(WALL_GAP, length - WALL_GAP, size, AISLE * 1.4),
  );
  return {
    hasFront: false,
    tables: centers.map((center) => ({
      ...center,
      shape: "rect",
      width: tableWidth,
      height: size,
    })),
    seats: centers.flatMap(({ x, y }) =>
      [-reach, reach].flatMap((side) =>
        alongEdge(size, perSide).map((offset) => ({
          x: round(x + side),
          y: round(y + offset),
        })),
      ),
    ),
  };
}

function layoutClassroom({ width, length, size }: RoomSettings): RoomLayout {
  const depth = 0.5;
  const perDesk = seatsAlong(size, STRAIGHT_EDGE);
  const centers = grid(
    spread(WALL_GAP, width - WALL_GAP, size, AISLE * 0.8),
    spread(FRONT_SPACE, length - WALL_GAP, depth + CHAIR_DEPTH, 0.5),
  );
  return {
    hasFront: true,
    tables: centers.map(({ x, y }) => ({
      x,
      y: round(y - CHAIR_DEPTH / 2),
      shape: "rect",
      width: size,
      height: depth,
    })),
    seats: centers.flatMap(({ x, y }) =>
      alongEdge(size, perDesk).map((offset) => ({
        x: round(x + offset),
        y: round(y + depth / 2),
      })),
    ),
  };
}

function layoutTheatre({ width, length, size }: RoomSettings): RoomLayout {
  // Two blocks of chairs, with an aisle down the middle.
  const middle = width / 2;
  const halfAisle = 0.7;
  const columns = [
    ...spread(WALL_GAP, middle - halfAisle, 0.56, 0),
    ...spread(middle + halfAisle, width - WALL_GAP, 0.56, 0),
  ];
  return {
    hasFront: true,
    tables: [],
    seats: grid(columns, spread(FRONT_SPACE, length - WALL_GAP, size, 0)),
  };
}

function grid(columns: number[], rows: number[]): Point[] {
  return rows.flatMap((y) => columns.map((x) => ({ x, y })));
}

/** Evenly spaced offsets from the middle of an edge. */
function alongEdge(edge: number, count: number): number[] {
  const step = edge / count;
  return Array.from(
    { length: count },
    (_, i) => -edge / 2 + step * (i + 0.5),
  );
}
