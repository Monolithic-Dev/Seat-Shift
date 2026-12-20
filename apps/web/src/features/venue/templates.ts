import type {
  EnvironmentDTO,
  EventType,
  PlacementDTO,
  ServiceDTO,
  ServiceType,
  SnapshotDTO,
  StructureDTO,
  StructureType,
  TableLayoutDTO,
  TableShape,
  VenueLayoutDTO,
  ZoneDTO,
} from "@/lib/api/generated";

import { arrangeSeats, toMillimetre } from "./table-seats";

/**
 * Starting halls. The stage end is at -z and the entrance at +z. Each hall grows
 * with the number of guests, and once saved it is an ordinary, editable event.
 */

export type TemplateId =
  "wedding" | "corporate" | "conference" | "networking" | "blank";

/** The API's limits for one event. */
export const MAX_TABLES = 30;
export const MAX_SEATS = 200;

/** Leaves a few seats free, so late guests can be simulated. */
const SPARE_SEATS = 1.1;
/** One table in three has a seat with wheelchair space. */
const ACCESSIBLE_EVERY = 3;
const PARTY_SIZE = 4;

type Template = {
  name: string;
  detail: string;
  /** Used when the organizer does not say how many are coming. */
  guests: number;
  maxSeats: number;
  plan: (guests: number) => Blueprint;
};

type TableKind = {
  noun: string;
  shape: TableShape;
  width: number;
  depth: number;
  seats: number;
};

type Blueprint = {
  width: number;
  depth: number;
  kind: TableKind;
  tables: { x: number; z: number; vip?: boolean }[];
  structures: StructureDTO[];
  services: ServiceDTO[];
  zones: ZoneDTO[];
};

type Grid = {
  columns: number;
  pitchX: number;
  pitchZ: number;
  /** Space kept free at the stage end and the entrance end. */
  front: number;
  back: number;
  /** Space kept free at the two sides together. */
  sides: number;
};

const BANQUET: TableKind = {
  noun: "Table",
  shape: "ROUND",
  width: 1.6,
  depth: 1.6,
  seats: 8,
};
const LONG_TABLE: TableKind = {
  noun: "Table",
  shape: "RECTANGLE",
  width: 3.6,
  depth: 1.2,
  seats: 12,
};
const CHAIR_ROW: TableKind = {
  noun: "Row",
  shape: "ROW",
  width: 6,
  depth: 0.6,
  seats: 10,
};
const SMALL_ROUND: TableKind = {
  noun: "Table",
  shape: "ROUND",
  width: 1.1,
  depth: 1.1,
  seats: 5,
};

export const TEMPLATES: Record<TemplateId, Template> = {
  wedding: {
    name: "Wedding banquet",
    detail: "Round tables, stage, dance floor and buffets",
    guests: 88,
    maxSeats: maxSeats(BANQUET),
    plan: planWedding,
  },
  corporate: {
    name: "Corporate dinner",
    detail: "Long tables, stage and catering",
    guests: 80,
    maxSeats: maxSeats(LONG_TABLE),
    plan: planCorporate,
  },
  conference: {
    name: "Conference",
    detail: "Rows facing a stage, registration and drinks",
    guests: 110,
    maxSeats: maxSeats(CHAIR_ROW),
    plan: planConference,
  },
  networking: {
    name: "Networking",
    detail: "Small tables, drinks and a photo booth",
    guests: 65,
    maxSeats: maxSeats(SMALL_ROUND),
    plan: planNetworking,
  },
  blank: {
    name: "Start from scratch",
    detail: "An empty hall",
    guests: 0,
    maxSeats: 0,
    plan: () => ({
      width: 20,
      depth: 15,
      kind: BANQUET,
      tables: [],
      structures: [],
      services: [],
      zones: [],
    }),
  },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

export const TEMPLATE_FOR: Record<EventType, TemplateId> = {
  WEDDING: "wedding",
  CORPORATE: "corporate",
  CONFERENCE: "conference",
  NETWORKING: "networking",
  OTHER: "blank",
};

export type StartingHall = {
  layout: VenueLayoutDTO;
  seating: Omit<SnapshotDTO, "schemaVersion" | "title">;
};

type HallOptions = {
  expectedGuests: number | null;
  /** Adds made-up guests, already seated. */
  sampleGuests: boolean;
};

/** Builds a hall and the seating plan that matches it. */
export function buildHall(
  id: TemplateId,
  { expectedGuests, sampleGuests }: HallOptions,
): StartingHall {
  const guestCount = expectedGuests ?? TEMPLATES[id].guests;
  const { width, depth, kind, tables, ...objects } =
    TEMPLATES[id].plan(guestCount);
  const places = arrangeSeats(kind, kind.seats);

  const tableLayouts: TableLayoutDTO[] = tables.map(({ x, z, vip }, i) => ({
    tableId: `table-${i + 1}`,
    shape: kind.shape,
    category: vip ? "VIP" : "STANDARD",
    placement: place({ x, z, width: kind.width, depth: kind.depth, height: 0.75 }),
    environment: {},
  }));
  const seats = tableLayouts.flatMap(({ tableId }, table) =>
    places.map((seat, i) => ({
      ...seat,
      seatId: `${tableId}-seat-${i + 1}`,
      tableId,
      accessible: i === 0 && table % ACCESSIBLE_EVERY === 0,
    })),
  );

  return {
    layout: {
      layoutVersion: 1,
      hall: {
        name: "Main hall",
        width: toMillimetre(width),
        depth: toMillimetre(depth),
        height: 5,
        environment: {
          temperature: "NEUTRAL",
          draught: "LOW",
          noise: "MODERATE",
          stageView: "MODERATE",
          crowd: "MEDIUM",
        },
      },
      tables: tableLayouts,
      seats: seats.map(({ seatId, x, z, rotationY }) => ({
        seatId,
        x,
        z,
        rotationY,
        environment: {},
      })),
      ...objects,
    },
    seating: {
      tables: tableLayouts.map(({ tableId }, i) => ({
        tableId,
        label: `${kind.noun} ${i + 1}`,
        capacity: kind.seats,
      })),
      seats: seats.map(({ seatId, tableId, accessible }) => ({
        seatId,
        tableId,
        accessible,
        usable: true,
      })),
      ...(sampleGuests
        ? seatSampleGuests(seats.slice(0, guestCount))
        : { guests: [], rules: [], assignments: [] }),
    },
  };
}

type TemplateSeat = { seatId: string; tableId: string; accessible: boolean };

/** Fills seats in order with made-up guests, in parties who want to stay together. */
function seatSampleGuests(
  seats: TemplateSeat[],
): Pick<SnapshotDTO, "guests" | "rules" | "assignments"> {
  const guestId = (i: number) => `guest-${i + 1}`;
  // Every other accessible seat stays with a guest who could sit elsewhere.
  let accessibleSeats = 0;
  return {
    guests: seats.map(({ accessible }, i) => ({
      guestId: guestId(i),
      alias: `Guest ${i + 1}`,
      needsAccessible: accessible && accessibleSeats++ % 2 === 0,
    })),
    assignments: seats.map(({ seatId }, i) => ({
      guestId: guestId(i),
      seatId,
    })),
    rules: seats.flatMap(({ tableId }, i) => {
      const atTable = i - seats.findIndex((seat) => seat.tableId === tableId);
      return atTable % PARTY_SIZE === 0
        ? []
        : {
            ruleId: `party-${i + 1}`,
            type: "PREFER_SAME" as const,
            guestA: guestId(i - 1),
            guestB: guestId(i),
            weight: 5,
          };
    }),
  };
}

function maxSeats({ seats }: TableKind): number {
  return Math.min(MAX_TABLES, Math.floor(MAX_SEATS / seats)) * seats;
}

/** Sizes the hall around enough tables for the guests, in centred rows. */
function layOutTables(guests: number, kind: TableKind, grid: Grid) {
  const { columns, pitchX, pitchZ, front, back, sides } = grid;
  const count = Math.min(
    maxSeats(kind) / kind.seats,
    Math.max(1, Math.ceil((guests * SPARE_SEATS) / kind.seats)),
  );
  const rows = Math.ceil(count / columns);
  const width = columns * pitchX + sides;
  const depth = front + rows * pitchZ + back;
  const top = -depth / 2;
  const tables = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: toMillimetre(((i % columns) - (inRow - 1) / 2) * pitchX),
      z: toMillimetre(top + front + (row + 0.5) * pitchZ),
    };
  });
  /** The rows of tables, from the first to the last. */
  const seating = {
    middle: top + front + (rows * pitchZ) / 2,
    depth: rows * pitchZ,
    firstRow: top + front + pitchZ / 2,
    lastRow: top + front + (rows - 0.5) * pitchZ,
  };
  return { kind, width, depth, top, bottom: depth / 2, tables, seating };
}

function planWedding(guests: number): Blueprint {
  const pitch = 3.7;
  const { top, bottom, seating, ...room } = layOutTables(guests, BANQUET, {
    columns: 6,
    pitchX: pitch,
    pitchZ: pitch,
    front: 10,
    back: 4.5,
    sides: 2,
  });
  const { width, tables } = room;
  return {
    ...room,
    // The two tables closest to the stage.
    tables: tables.map((table) => ({
      ...table,
      vip: table.z === tables[0].z && Math.abs(table.x) < pitch,
    })),
    structures: [
      structure("STAGE", "Main stage", { z: top + 1.7, width: 8, depth: 2.4, height: 0.6 }),
      structure("DANCE_FLOOR", "Dance floor", { z: top + 6.2, width: 7, depth: 5, height: 0.03 }),
      ...doors(room.width, bottom),
    ],
    services: [
      service("BUFFET", "Buffet, left", { x: -width / 4, z: bottom - 1.3, width: 4 }, 40),
      service("BUFFET", "Buffet, right", { x: width / 4, z: bottom - 1.3, width: 4 }, 40),
      service("BEVERAGE", "Drinks", { x: width / 2 - 1.2, z: top + 6.2, width: 3, rotationY: 90 }, 30),
      service("GIFT_COUNTER", "Gifts", { x: -width / 2 + 2.5, z: top + 1.5, width: 2 }, 10),
    ],
    zones: [
      zone("Warm side", { x: -width / 4, z: seating.middle, width: width / 2, depth: seating.depth }, { temperature: "WARM" }),
      zone("Best view", { z: seating.firstRow, width, depth: pitch }, { stageView: "GOOD", noise: "LOUD" }),
      ...(seating.lastRow > seating.firstRow
        ? [zone("Quiet end", { z: seating.lastRow, width, depth: pitch }, { noise: "QUIET", stageView: "POOR" })]
        : []),
    ],
  };
}

function planCorporate(guests: number): Blueprint {
  const { top, bottom, seating, ...room } = layOutTables(guests, LONG_TABLE, {
    columns: 3,
    pitchX: 5,
    pitchZ: 3.4,
    front: 5,
    back: 4.5,
    // Leaves the emergency exits free.
    sides: 3.5,
  });
  const { width } = room;
  return {
    ...room,
    structures: [
      structure("STAGE", "Stage", { z: top + 1.6, width: 6, depth: 2.2, height: 0.5 }),
      ...doors(width, bottom),
    ],
    services: [
      service("CATERING", "Catering", { x: width / 2 - 3, z: bottom - 1.3, width: 4, depth: 1.4 }, 60, "STAFF_ONLY"),
      service("REGISTRATION", "Registration", { x: -width / 2 + 3, z: bottom - 1.3, width: 3 }, 20),
    ],
    zones: [
      zone("Best view", { z: seating.firstRow, width, depth: 3.4 }, { stageView: "GOOD" }),
      zone("Staff area", { x: width / 2 - 3, z: bottom - 1.5, width: 6, depth: 3 }, { noise: "LOUD" }, "STAFF_ONLY"),
    ],
  };
}

function planConference(guests: number): Blueprint {
  const { top, bottom, seating, ...room } = layOutTables(guests, CHAIR_ROW, {
    columns: 2,
    pitchX: 7.4,
    pitchZ: 1.2,
    front: 5.5,
    back: 5,
    sides: 4,
  });
  const { width } = room;
  return {
    ...room,
    structures: [
      structure("STAGE", "Stage", { z: top + 1.7, width: 9, depth: 2.4, height: 0.6 }),
      ...doors(width, bottom),
    ],
    services: [
      service("REGISTRATION", "Registration", { x: -6, z: bottom - 1.5, width: 3 }, 30),
      service("INFORMATION", "Information", { x: 3.4, z: bottom - 1.5, width: 1.8 }, 10),
      service("BEVERAGE", "Drinks", { x: 7, z: bottom - 1.5, width: 3 }, 30),
    ],
    zones: [
      zone("Front half", { z: seating.middle - seating.depth / 4, width, depth: seating.depth / 2 }, { stageView: "GOOD" }),
      zone("Back half", { z: seating.middle + seating.depth / 4, width, depth: seating.depth / 2 }, { draught: "MEDIUM" }),
    ],
  };
}

function planNetworking(guests: number): Blueprint {
  const { top, bottom, seating, ...room } = layOutTables(guests, SMALL_ROUND, {
    columns: 5,
    pitchX: 3.3,
    pitchZ: 3.3,
    front: 3.5,
    back: 4,
    sides: 2,
  });
  const { width } = room;
  return {
    ...room,
    structures: doors(width, bottom),
    services: [
      service("BEVERAGE", "Drinks, left", { x: -width / 4 - 1, z: top + 1.3, width: 3 }, 30),
      service("BEVERAGE", "Drinks, right", { x: width / 4 + 1, z: top + 1.3, width: 3 }, 30),
      service("PHOTO_BOOTH", "Photo booth", { z: top + 1.5, width: 2.4, depth: 1.8, height: 2.2 }, 6),
      service("REGISTRATION", "Registration", { x: -width / 2 + 3, z: bottom - 1.3, width: 3 }, 20),
    ],
    zones: [
      zone("Near the drinks", { z: seating.firstRow, width, depth: 3.3 }, { crowd: "HIGH", noise: "LOUD" }),
    ],
  };
}

type Spot = Pick<PlacementDTO, "width"> & Partial<PlacementDTO>;

function place(spot: Spot): PlacementDTO {
  const { x = 0, y = 0, z = 0, rotationY = 0, width, height = 0.95, depth = 0.9 } = spot;
  return {
    x: toMillimetre(x),
    y,
    z: toMillimetre(z),
    rotationY,
    width: toMillimetre(width),
    height,
    depth: toMillimetre(depth),
  };
}

const toId = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function structure(type: StructureType, label: string, spot: Spot): StructureDTO {
  return { structureId: toId(label), type, label, placement: place(spot) };
}

function service(
  type: ServiceType,
  label: string,
  spot: Spot,
  capacity: number,
  access: ServiceDTO["access"] = "PUBLIC",
): ServiceDTO {
  return {
    serviceId: toId(label),
    type,
    label,
    placement: place(spot),
    capacity,
    open: true,
    accessible: true,
    access,
  };
}

function zone(
  label: string,
  spot: Spot,
  environment: EnvironmentDTO,
  access: ZoneDTO["access"] = "PUBLIC",
): ZoneDTO {
  return {
    zoneId: toId(label),
    label,
    placement: place({ ...spot, height: 0.01 }),
    access,
    environment,
  };
}

/** A main entrance opposite the stage, and an emergency exit on each side. */
function doors(width: number, bottom: number): StructureDTO[] {
  const wall = { depth: 0.2, height: 2.2 };
  return [
    structure("ENTRANCE", "Entrance", { ...wall, z: bottom, width: 2.4 }),
    structure("EMERGENCY_EXIT", "Left emergency exit", { ...wall, x: -width / 2, width: 1.4, rotationY: 90 }),
    structure("EMERGENCY_EXIT", "Right emergency exit", { ...wall, x: width / 2, width: 1.4, rotationY: 90 }),
  ];
}
