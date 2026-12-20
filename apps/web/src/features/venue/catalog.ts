import type {
  Access,
  EnvironmentDTO,
  PlacementDTO,
  ServiceType,
  StructureType,
  TableShape,
} from "@/lib/api/generated";

import type { NewObject } from "./plan";

export const SHAPE_LABEL: Record<TableShape, string> = {
  ROUND: "Round table",
  RECTANGLE: "Long table",
  ROW: "Row of chairs",
};

export const STRUCTURE_LABEL: Record<StructureType, string> = {
  STAGE: "Stage",
  DANCE_FLOOR: "Dance floor",
  ENTRANCE: "Entrance",
  EMERGENCY_EXIT: "Emergency exit",
  DOOR: "Door",
  WINDOW: "Window",
  WALL: "Wall",
  PILLAR: "Pillar",
  WALKWAY: "Walkway",
  STAIRS: "Stairs",
  RAMP: "Ramp",
  DECORATION: "Decoration",
};

export const SERVICE_LABEL: Record<ServiceType, string> = {
  BUFFET: "Buffet",
  BEVERAGE: "Drinks",
  CATERING: "Catering",
  PHOTO_BOOTH: "Photo booth",
  GIFT_COUNTER: "Gift counter",
  MEDICAL: "First aid",
  RESTROOM: "Restroom",
  REGISTRATION: "Registration",
  INFORMATION: "Information",
};

export const ACCESS_LABEL: Record<Access, string> = {
  PUBLIC: "Everyone",
  STAFF_ONLY: "Staff only",
  RESTRICTED: "Invited guests",
};

/** Width, depth and height in metres. */
type Size = [width: number, depth: number, height: number];

const TABLE: Record<TableShape, { label: string; size: Size; seats: number }> = {
  ROUND: { label: "Table", size: [1.6, 1.6, 0.75], seats: 8 },
  RECTANGLE: { label: "Table", size: [3.6, 1.2, 0.75], seats: 12 },
  ROW: { label: "Row", size: [6, 0.6, 0.75], seats: 10 },
};

const STRUCTURE: Record<StructureType, Size> = {
  STAGE: [6, 2.4, 0.6],
  DANCE_FLOOR: [5, 5, 0.03],
  ENTRANCE: [2.4, 0.2, 2.2],
  EMERGENCY_EXIT: [1.4, 0.2, 2.2],
  DOOR: [1, 0.2, 2.1],
  WINDOW: [2, 0.2, 1.4],
  WALL: [4, 0.2, 2.4],
  PILLAR: [0.5, 0.5, 4],
  WALKWAY: [1.5, 6, 0.01],
  STAIRS: [2, 1.2, 0.6],
  RAMP: [1.2, 3, 0.4],
  DECORATION: [0.8, 0.8, 1.4],
};

const SERVICE: Record<ServiceType, { size: Size; capacity: number }> = {
  BUFFET: { size: [4, 0.9, 0.95], capacity: 40 },
  BEVERAGE: { size: [3, 0.9, 1.05], capacity: 30 },
  CATERING: { size: [4, 1.4, 0.95], capacity: 60 },
  PHOTO_BOOTH: { size: [2.4, 1.8, 2.2], capacity: 6 },
  GIFT_COUNTER: { size: [2, 0.9, 0.95], capacity: 10 },
  MEDICAL: { size: [2, 2, 2], capacity: 4 },
  RESTROOM: { size: [3, 2.4, 2.4], capacity: 6 },
  REGISTRATION: { size: [3, 0.9, 1.05], capacity: 20 },
  INFORMATION: { size: [1.8, 0.9, 1.05], capacity: 10 },
};

const ZONES: { label: string; environment: EnvironmentDTO }[] = [
  { label: "Warm area", environment: { temperature: "WARM" } },
  { label: "Cool area", environment: { temperature: "COLD" } },
  { label: "Quiet area", environment: { noise: "QUIET" } },
  { label: "Best view", environment: { stageView: "GOOD" } },
  { label: "Plain area", environment: {} },
];

const at = ([width, depth, height]: Size): PlacementDTO => ({
  x: 0,
  y: 0,
  z: 0,
  rotationY: 0,
  width,
  height,
  depth,
});

/** Marks something dragged out of the catalog, which carries its name. */
export const DRAG_TYPE = "application/x-seatshift-object";

export type CatalogItem = { name: string; object: NewObject };

const keys = <T extends string>(record: Record<T, unknown>) =>
  Object.keys(record) as T[];

/** Everything that can be added to a hall, in the order it is offered. */
export const CATALOG: { title: string; items: CatalogItem[] }[] = [
  {
    title: "Tables and chairs",
    items: keys(TABLE).map((shape) => ({
      name: SHAPE_LABEL[shape],
      object: {
        kind: "table",
        label: `${TABLE[shape].label} 1`,
        seats: TABLE[shape].seats,
        table: { shape, category: "STANDARD", placement: at(TABLE[shape].size), environment: {} },
      },
    })),
  },
  {
    title: "Services",
    items: keys(SERVICE).map((type) => ({
      name: SERVICE_LABEL[type],
      object: {
        kind: "service",
        service: {
          type,
          label: SERVICE_LABEL[type],
          placement: at(SERVICE[type].size),
          capacity: SERVICE[type].capacity,
          open: true,
          accessible: true,
          access: "PUBLIC",
        },
      },
    })),
  },
  {
    title: "Stage, doors and building",
    items: keys(STRUCTURE).map((type) => ({
      name: STRUCTURE_LABEL[type],
      object: {
        kind: "structure",
        structure: { type, label: STRUCTURE_LABEL[type], placement: at(STRUCTURE[type]) },
      },
    })),
  },
  {
    title: "Areas with their own conditions",
    items: ZONES.map(({ label, environment }) => ({
      name: label,
      object: {
        kind: "zone",
        zone: { label, environment, access: "PUBLIC", placement: at([6, 6, 0.01]) },
      },
    })),
  },
];

/** The size a new object starts with. */
export function placementOf(object: NewObject): PlacementDTO {
  switch (object.kind) {
    case "table":
      return object.table.placement;
    case "structure":
      return object.structure.placement;
    case "service":
      return object.service.placement;
    case "zone":
      return object.zone.placement;
  }
}

/** The same object, standing somewhere else. */
export function moveTo(object: NewObject, spot: Partial<PlacementDTO>): NewObject {
  const placement = { ...placementOf(object), ...spot };
  switch (object.kind) {
    case "table":
      return { ...object, table: { ...object.table, placement } };
    case "structure":
      return { ...object, structure: { ...object.structure, placement } };
    case "service":
      return { ...object, service: { ...object.service, placement } };
    case "zone":
      return { ...object, zone: { ...object.zone, placement } };
  }
}
