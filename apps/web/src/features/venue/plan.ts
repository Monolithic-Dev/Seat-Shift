import type {
  EventInfoDTO,
  GuestDTO,
  HallDTO,
  PlacementDTO,
  SeatDTO,
  SeatLayoutDTO,
  ServiceDTO,
  SnapshotDTO,
  StructureDTO,
  StructureType,
  TableDTO,
  TableLayoutDTO,
  VenueLayoutDTO,
  ZoneDTO,
} from "@/lib/api/generated";

import { arrangeSeats, CHAIR_DEPTH, toMillimetre } from "./table-seats";

/**
 * Everything an organizer can edit, and the edits. Each edit takes a plan and
 * returns a new one, so undo only has to keep the old plans.
 */
export type Plan = {
  info: EventInfoDTO;
  snapshot: SnapshotDTO;
  layout: VenueLayoutDTO;
};

/** Changes the plan. Edits with the same tag undo together. */
export type Edit = (change: (plan: Plan) => Plan, tag?: string) => void;

export type Rule = SnapshotDTO["rules"][number];

export type ObjectKind = "table" | "structure" | "service" | "zone";
/** Something that stands in the hall and can be moved and resized. */
export type ObjectRef = { kind: ObjectKind; id: string };
export type Selection =
  | ObjectRef
  | { kind: "seat"; id: string }
  | { kind: "guest"; id: string }
  | { kind: "hall"; id: "hall" };

/** The API's limits for one event. */
export const LIMITS = {
  table: 30,
  seat: 200,
  guest: 200,
  rule: 500,
  structure: 60,
  service: 30,
  zone: 20,
} as const;

export const HALL_SIDE = { min: 3, max: 100 };
export const HALL_HEIGHT = { min: 2, max: 30 };
export const OBJECT_SIZE = { min: 0.1, max: 100 };

/** Less than this for each chair, in metres, and guests cannot sit down. */
export const CHAIR_WIDTH = 0.5;
const ROOMY_CHAIR_WIDTH = 0.6;

export const isObject = (ref: Selection | null): ref is ObjectRef =>
  ref !== null && !["seat", "guest", "hall"].includes(ref.kind);

export const isSame = (a: Selection | null, b: Selection | null): boolean =>
  a?.kind === b?.kind && a?.id === b?.id;

const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, value));

const turnTo360 = (degrees: number) => toMillimetre(((degrees % 360) + 360) % 360);

// ---------------------------------------------------------------- looking up

export type HallObject = {
  ref: ObjectRef;
  label: string;
  placement: PlacementDTO;
};

/** Every object in the hall, with its name. */
export function listObjects({ snapshot, layout }: Plan): HallObject[] {
  const tableLabel = new Map(snapshot.tables.map((t) => [t.tableId, t.label]));
  return [
    ...layout.tables.map(({ tableId, placement }) => ({
      ref: { kind: "table" as const, id: tableId },
      label: tableLabel.get(tableId) ?? tableId,
      placement,
    })),
    ...layout.structures.map(({ structureId, label, placement }) => ({
      ref: { kind: "structure" as const, id: structureId },
      label,
      placement,
    })),
    ...layout.services.map(({ serviceId, label, placement }) => ({
      ref: { kind: "service" as const, id: serviceId },
      label,
      placement,
    })),
    ...layout.zones.map(({ zoneId, label, placement }) => ({
      ref: { kind: "zone" as const, id: zoneId },
      label,
      placement,
    })),
  ];
}

export function findObject(plan: Plan, ref: ObjectRef): HallObject | undefined {
  return listObjects(plan).find((object) => isSame(object.ref, ref));
}

/** False when undo or a newer version has taken the selected thing away. */
export function exists(plan: Plan, ref: Selection): boolean {
  switch (ref.kind) {
    case "hall":
      return true;
    case "seat":
      return plan.snapshot.seats.some((seat) => seat.seatId === ref.id);
    case "guest":
      return plan.snapshot.guests.some((guest) => guest.guestId === ref.id);
    default:
      return findObject(plan, ref) !== undefined;
  }
}

/** A table's seats in the order they stand. The API returns them sorted as text. */
export function seatsAt({ snapshot }: Pick<Plan, "snapshot">, tableId: string): SeatDTO[] {
  return snapshot.seats
    .filter((seat) => seat.tableId === tableId)
    .sort((a, b) => a.seatId.localeCompare(b.seatId, "en", { numeric: true }));
}

/** "Table 3, seat 2" for each seat. */
export function seatNames(snapshot: SnapshotDTO): Map<string, string> {
  return new Map(
    snapshot.tables.flatMap(({ tableId, label }) =>
      seatsAt({ snapshot }, tableId).map(({ seatId }, i): [string, string] => [
        seatId,
        `${label}, seat ${i + 1}`,
      ]),
    ),
  );
}

// ------------------------------------------------------------- moving things

/** Doors, windows and exits belong in a wall. */
const IN_WALL: StructureType[] = ["ENTRANCE", "EMERGENCY_EXIT", "DOOR", "WINDOW"];
/** How close to a wall something snaps into it, in metres. */
const WALL_REACH = 1.2;

export function belongsInWall(type: StructureType): boolean {
  return IN_WALL.includes(type);
}

/** The place in the nearest wall, if that is close enough. */
export function snapToWall(
  hall: HallDTO,
  spot: { x: number; z: number },
  reach = WALL_REACH,
): Pick<PlacementDTO, "x" | "z" | "rotationY"> | null {
  const [x, z] = [hall.width / 2, hall.depth / 2];
  const walls = [
    { gap: Math.abs(spot.x + x), x: -x, z: spot.z, rotationY: 90 },
    { gap: Math.abs(spot.x - x), x, z: spot.z, rotationY: 90 },
    { gap: Math.abs(spot.z + z), x: spot.x, z: -z, rotationY: 0 },
    { gap: Math.abs(spot.z - z), x: spot.x, z, rotationY: 0 },
  ];
  const nearest = walls.reduce((a, b) => (b.gap < a.gap ? b : a));
  if (nearest.gap > reach) return null;
  return {
    x: toMillimetre(clamp(nearest.x, { min: -x, max: x })),
    z: toMillimetre(clamp(nearest.z, { min: -z, max: z })),
    rotationY: nearest.rotationY,
  };
}

function editPlacement(
  placement: PlacementDTO,
  patch: Partial<PlacementDTO>,
  hall: HallDTO,
): PlacementDTO {
  const next = { ...placement, ...patch };
  const size = (value: number) => toMillimetre(clamp(value, OBJECT_SIZE));
  return {
    x: toMillimetre(clamp(next.x, { min: -hall.width / 2, max: hall.width / 2 })),
    y: toMillimetre(clamp(next.y, { min: 0, max: hall.height })),
    z: toMillimetre(clamp(next.z, { min: -hall.depth / 2, max: hall.depth / 2 })),
    rotationY: turnTo360(next.rotationY),
    width: size(next.width),
    height: toMillimetre(clamp(next.height, { min: 0.01, max: HALL_HEIGHT.max })),
    depth: size(next.depth),
  };
}

/** Moves, turns or resizes an object. Chairs follow their table. */
export function placeObject(
  plan: Plan,
  { kind, id }: ObjectRef,
  patch: Partial<PlacementDTO>,
): Plan {
  const { hall } = plan.layout;
  switch (kind) {
    case "table":
      return editTable(plan, id, { placement: patch });
    case "structure":
      return editStructure(plan, id, (item) => ({
        ...item,
        placement: editPlacement(item.placement, patch, hall),
      }));
    case "service":
      return editService(plan, id, (item) => ({
        ...item,
        placement: editPlacement(item.placement, patch, hall),
      }));
    case "zone":
      return editZone(plan, id, (item) => ({
        ...item,
        placement: editPlacement(item.placement, patch, hall),
      }));
  }
}

/** Moves an object by hand. Doors and exits slide along the nearest wall. */
export function moveObject(
  plan: Plan,
  ref: ObjectRef,
  spot: { x: number; z: number },
): Plan {
  const type =
    ref.kind === "structure"
      ? plan.layout.structures.find((item) => item.structureId === ref.id)?.type
      : undefined;
  if (!type || !belongsInWall(type)) return placeObject(plan, ref, spot);
  // A door or window can also stand in a wall inside the hall.
  const reach = type === "ENTRANCE" || type === "EMERGENCY_EXIT" ? Infinity : undefined;
  return placeObject(plan, ref, snapToWall(plan.layout.hall, spot, reach) ?? spot);
}

const withLayout = (plan: Plan, patch: Partial<VenueLayoutDTO>): Plan => ({
  ...plan,
  layout: { ...plan.layout, ...patch },
});

const withSnapshot = (plan: Plan, patch: Partial<SnapshotDTO>): Plan => ({
  ...plan,
  snapshot: { ...plan.snapshot, ...patch },
});

export function editStructure(
  plan: Plan,
  id: string,
  edit: (structure: StructureDTO) => StructureDTO,
): Plan {
  return withLayout(plan, {
    structures: plan.layout.structures.map((item) =>
      item.structureId === id ? edit(item) : item,
    ),
  });
}

export function editService(
  plan: Plan,
  id: string,
  edit: (service: ServiceDTO) => ServiceDTO,
): Plan {
  return withLayout(plan, {
    services: plan.layout.services.map((item) =>
      item.serviceId === id ? edit(item) : item,
    ),
  });
}

export function editZone(
  plan: Plan,
  id: string,
  edit: (zone: ZoneDTO) => ZoneDTO,
): Plan {
  return withLayout(plan, {
    zones: plan.layout.zones.map((item) =>
      item.zoneId === id ? edit(item) : item,
    ),
  });
}

/** Doors that stood in a wall move with it. */
export function editHall(plan: Plan, patch: Partial<HallDTO>): Plan {
  const before = plan.layout.hall;
  const next = { ...before, ...patch };
  const side = (value: number) => toMillimetre(clamp(value, HALL_SIDE));
  const hall: HallDTO = {
    ...next,
    width: side(next.width),
    depth: side(next.depth),
    height: toMillimetre(clamp(next.height, HALL_HEIGHT)),
  };
  return withLayout(plan, {
    hall,
    structures: plan.layout.structures.map((item) => {
      const { x, z } = item.placement;
      const wall = belongsInWall(item.type) && snapToWall(before, item.placement, 0.01);
      if (!wall) return item;
      const along = wall.rotationY === 90;
      return {
        ...item,
        placement: {
          ...item.placement,
          x: along ? (Math.sign(x) * hall.width) / 2 : clamp(x, { min: -hall.width / 2, max: hall.width / 2 }),
          z: along ? clamp(z, { min: -hall.depth / 2, max: hall.depth / 2 }) : (Math.sign(z) * hall.depth) / 2,
        },
      };
    }),
  });
}

// ------------------------------------------------------------ tables, chairs

type TablePatch = Partial<Pick<TableLayoutDTO, "shape" | "category" | "environment">> & {
  label?: string;
  placement?: Partial<PlacementDTO>;
};

export function editTable(
  plan: Plan,
  id: string,
  { label, placement: spot, ...patch }: TablePatch,
): Plan {
  const { hall } = plan.layout;
  const old = plan.layout.tables.find((table) => table.tableId === id);
  if (!old) return plan;

  const shape = patch.shape ?? old.shape;
  const wanted = { ...old.placement, ...spot };
  if (shape === "ROUND") {
    // A round table has one size. Follow the side that changed.
    const size = wanted.depth === old.placement.depth ? wanted.width : wanted.depth;
    wanted.width = size;
    wanted.depth = size;
  }
  const placement = editPlacement(old.placement, wanted, hall);
  const next = withSnapshot(
    withLayout(plan, {
      tables: plan.layout.tables.map((table) =>
        table.tableId === id ? { ...table, ...patch, placement } : table,
      ),
    }),
    {
      tables: plan.snapshot.tables.map((table) =>
        table.tableId === id && label ? { ...table, label } : table,
      ),
    },
  );
  const isReshaped =
    shape !== old.shape ||
    placement.width !== old.placement.width ||
    placement.depth !== old.placement.depth;
  return isReshaped ? rearrange(next, id) : next;
}

/** Puts a table's chairs back in their usual places around it. */
export function rearrange(plan: Plan, tableId: string): Plan {
  const table = plan.layout.tables.find((item) => item.tableId === tableId);
  if (!table) return plan;
  const seats = seatsAt(plan, tableId);
  const places = arrangeSeats(
    { shape: table.shape, ...pick(table.placement) },
    seats.length,
  );
  const placeOf = new Map(seats.map(({ seatId }, i) => [seatId, places[i]]));
  return withLayout(plan, {
    seats: plan.layout.seats.map((seat) => ({
      ...seat,
      ...placeOf.get(seat.seatId),
    })),
  });
}

const pick = ({ width, depth }: PlacementDTO) => ({ width, depth });

/** The smallest table where this many chairs fit comfortably. */
function roomFor(table: TableLayoutDTO, seats: number): Partial<PlacementDTO> {
  const { width } = table.placement;
  const needed = {
    ROUND: (seats * ROOMY_CHAIR_WIDTH) / Math.PI - CHAIR_DEPTH,
    RECTANGLE: Math.ceil(seats / 2) * ROOMY_CHAIR_WIDTH,
    ROW: seats * CHAIR_WIDTH,
  }[table.shape];
  return needed > width ? { width: needed } : {};
}

/** Adds or removes chairs at the end. The table grows when they would not fit. */
export function setSeatCount(plan: Plan, tableId: string, wanted: number): Plan {
  const table = plan.layout.tables.find((item) => item.tableId === tableId);
  if (!table) return plan;
  const seats = seatsAt(plan, tableId);
  const spare = LIMITS.seat - plan.snapshot.seats.length;
  const total = clamp(Math.round(wanted), { min: 1, max: seats.length + spare });
  if (total === seats.length) return plan;

  let next = plan;
  if (total < seats.length) {
    next = removeSeats(next, seats.slice(total).map((seat) => seat.seatId));
  } else {
    const taken = seats.map((seat) => seat.seatId);
    const added: string[] = [];
    while (added.length < total - seats.length) {
      added.push(nextId(`${tableId}-seat`, [...taken, ...added]));
    }
    next = withSnapshot(
      withLayout(next, {
        seats: [
          ...next.layout.seats,
          ...added.map((seatId) => ({ seatId, x: 0, z: 0, rotationY: 0, environment: {} })),
        ],
      }),
      {
        seats: [
          ...next.snapshot.seats,
          ...added.map((seatId) => ({ seatId, tableId, accessible: false, usable: true })),
        ],
      },
    );
    next = editTable(next, tableId, { placement: roomFor(table, total) });
  }
  return rearrange(setCapacity(next, tableId), tableId);
}

const setCapacity = (plan: Plan, tableId: string): Plan =>
  withSnapshot(plan, {
    tables: plan.snapshot.tables.map((table) =>
      table.tableId === tableId
        ? { ...table, capacity: Math.max(1, seatsAt(plan, tableId).length) }
        : table,
    ),
  });

function removeSeats(plan: Plan, seatIds: string[]): Plan {
  const gone = new Set(seatIds);
  const { seats, assignments, rules } = plan.snapshot;
  return withSnapshot(
    withLayout(plan, {
      seats: plan.layout.seats.filter((seat) => !gone.has(seat.seatId)),
    }),
    {
      seats: seats.filter((seat) => !gone.has(seat.seatId)),
      assignments: assignments.filter(({ seatId }) => !gone.has(seatId)),
      rules: rules.filter((rule) => rule.type !== "LOCK" || !gone.has(rule.seatId)),
    },
  );
}

export function editSeat(
  plan: Plan,
  seatId: string,
  patch: Partial<Pick<SeatDTO, "accessible" | "usable">> &
    Partial<Omit<SeatLayoutDTO, "seatId">>,
): Plan {
  const { accessible, usable, ...place } = patch;
  const facts = {
    ...(accessible !== undefined && { accessible }),
    ...(usable !== undefined && { usable }),
  };
  if (place.x !== undefined) place.x = toMillimetre(clamp(place.x, { min: -100, max: 100 }));
  if (place.z !== undefined) place.z = toMillimetre(clamp(place.z, { min: -100, max: 100 }));
  if (place.rotationY !== undefined) place.rotationY = turnTo360(place.rotationY);
  return withSnapshot(
    withLayout(plan, {
      seats: plan.layout.seats.map((seat) =>
        seat.seatId === seatId ? { ...seat, ...place } : seat,
      ),
    }),
    {
      seats: plan.snapshot.seats.map((seat) =>
        seat.seatId === seatId ? { ...seat, ...facts } : seat,
      ),
    },
  );
}

/** Closes or opens every chair at a table. */
export function setTableOpen(plan: Plan, tableId: string, usable: boolean): Plan {
  return withSnapshot(plan, {
    seats: plan.snapshot.seats.map((seat) =>
      seat.tableId === tableId ? { ...seat, usable } : seat,
    ),
  });
}

// --------------------------------------------------- adding, copying, removing

/** The next free "table-7" style ID. */
export function nextId(prefix: string, taken: string[]): string {
  const numbers = taken
    .filter((id) => id.startsWith(`${prefix}-`))
    .map((id) => Number(id.slice(prefix.length + 1)))
    .filter(Number.isInteger);
  return `${prefix}-${Math.max(0, ...numbers) + 1}`;
}

/** The name itself if nobody uses it, or else "Table 4" after "Table 3". */
export function nextLabel(label: string, taken: string[]): string {
  const used = new Set(taken);
  if (!used.has(label)) return label;
  const stem = label.replace(/\s*\d+$/, "").slice(0, 70);
  let number = 2;
  while (used.has(`${stem} ${number}`)) number++;
  return `${stem} ${number}`;
}

export type NewObject =
  | { kind: "table"; table: Omit<TableLayoutDTO, "tableId">; label: string; seats: number }
  | { kind: "structure"; structure: Omit<StructureDTO, "structureId"> }
  | { kind: "service"; service: Omit<ServiceDTO, "serviceId"> }
  | { kind: "zone"; zone: Omit<ZoneDTO, "zoneId"> };

/** Why nothing more of this kind can be added, or `null`. */
export function whyFull(plan: Plan, kind: ObjectKind): string | null {
  const { tables, structures, services, zones } = plan.layout;
  const amount = { table: tables, structure: structures, service: services, zone: zones }[kind].length;
  if (amount >= LIMITS[kind]) return `An event can have up to ${LIMITS[kind]} ${kind}s.`;
  if (kind === "table" && plan.snapshot.seats.length >= LIMITS.seat) {
    return `An event can have up to ${LIMITS.seat} seats.`;
  }
  return null;
}

export function addObject(plan: Plan, object: NewObject): { plan: Plan; ref: ObjectRef } {
  const { tables, structures, services, zones } = plan.layout;
  switch (object.kind) {
    case "table": {
      const id = nextId("table", tables.map((table) => table.tableId));
      const labels = plan.snapshot.tables.map((table) => table.label);
      const label = nextLabel(object.label, labels);
      const empty = withSnapshot(
        withLayout(plan, { tables: [...tables, { ...object.table, tableId: id }] }),
        { tables: [...plan.snapshot.tables, { tableId: id, label, capacity: 1 }] },
      );
      return { plan: setSeatCount(empty, id, object.seats), ref: { kind: "table", id } };
    }
    case "structure": {
      const id = nextId("structure", structures.map((item) => item.structureId));
      const label = nextLabel(object.structure.label, structures.map((item) => item.label));
      return {
        plan: withLayout(plan, {
          structures: [...structures, { ...object.structure, structureId: id, label }],
        }),
        ref: { kind: "structure", id },
      };
    }
    case "service": {
      const id = nextId("service", services.map((item) => item.serviceId));
      const label = nextLabel(object.service.label, services.map((item) => item.label));
      return {
        plan: withLayout(plan, {
          services: [...services, { ...object.service, serviceId: id, label }],
        }),
        ref: { kind: "service", id },
      };
    }
    case "zone": {
      const id = nextId("zone", zones.map((item) => item.zoneId));
      const label = nextLabel(object.zone.label, zones.map((item) => item.label));
      return {
        plan: withLayout(plan, { zones: [...zones, { ...object.zone, zoneId: id, label }] }),
        ref: { kind: "zone", id },
      };
    }
  }
}

/** Adds a copy at the given spot. Guests are not copied. */
export function copyObject(
  plan: Plan,
  { kind, id }: ObjectRef,
  spot: { x: number; z: number },
): { plan: Plan; ref: ObjectRef } | null {
  const { tables, structures, services, zones } = plan.layout;
  switch (kind) {
    case "table": {
      const table = tables.find((item) => item.tableId === id);
      const label = plan.snapshot.tables.find((item) => item.tableId === id)?.label;
      if (!table || !label) return null;
      const seats = seatsAt(plan, id);
      const copy = addObject(plan, {
        kind,
        label,
        seats: seats.length,
        table: { ...table, placement: { ...table.placement, ...spot } },
      });
      // Each chair keeps its own place and settings.
      const layoutOf = new Map(plan.layout.seats.map((seat) => [seat.seatId, seat]));
      const copied = seatsAt(copy.plan, copy.ref.id).reduce((next, { seatId }, i) => {
        const { accessible, usable, seatId: source } = seats[i];
        const { x, z, rotationY, environment } = layoutOf.get(source)!;
        return editSeat(next, seatId, { accessible, usable, x, z, rotationY, environment });
      }, copy.plan);
      return { plan: copied, ref: copy.ref };
    }
    case "structure": {
      const structure = structures.find((item) => item.structureId === id);
      return structure
        ? addObject(plan, { kind, structure: { ...structure, placement: { ...structure.placement, ...spot } } })
        : null;
    }
    case "service": {
      const service = services.find((item) => item.serviceId === id);
      return service
        ? addObject(plan, { kind, service: { ...service, placement: { ...service.placement, ...spot } } })
        : null;
    }
    case "zone": {
      const zone = zones.find((item) => item.zoneId === id);
      return zone
        ? addObject(plan, { kind, zone: { ...zone, placement: { ...zone.placement, ...spot } } })
        : null;
    }
  }
}

export function remove(plan: Plan, { kind, id }: Selection): Plan {
  const { structures, services, zones } = plan.layout;
  switch (kind) {
    case "hall":
      return plan;
    case "guest":
      return removeGuests(plan, [id]);
    case "seat": {
      const seat = plan.snapshot.seats.find((item) => item.seatId === id);
      return seat ? setCapacity(removeSeats(plan, [id]), seat.tableId) : plan;
    }
    case "table":
      return removeTable(plan, id);
    case "structure":
      return withLayout(plan, { structures: structures.filter((item) => item.structureId !== id) });
    case "service":
      return withLayout(plan, { services: services.filter((item) => item.serviceId !== id) });
    case "zone":
      return withLayout(plan, { zones: zones.filter((item) => item.zoneId !== id) });
  }
}

function removeTable(plan: Plan, tableId: string): Plan {
  const next = removeSeats(plan, seatsAt(plan, tableId).map((seat) => seat.seatId));
  const keep = (table: TableDTO | TableLayoutDTO) => table.tableId !== tableId;
  return {
    ...next,
    snapshot: { ...next.snapshot, tables: next.snapshot.tables.filter(keep) },
    layout: { ...next.layout, tables: next.layout.tables.filter(keep) },
  };
}

// --------------------------------------------------------------------- guests

export function addGuests(plan: Plan, guests: Omit<GuestDTO, "guestId">[]): Plan {
  const all = [...plan.snapshot.guests];
  for (const guest of guests.slice(0, LIMITS.guest - all.length)) {
    all.push({ ...guest, guestId: nextId("guest", all.map((item) => item.guestId)) });
  }
  return withSnapshot(plan, { guests: all });
}

export function editGuest(
  plan: Plan,
  guestId: string,
  patch: Partial<Omit<GuestDTO, "guestId">>,
): Plan {
  return withSnapshot(plan, {
    guests: plan.snapshot.guests.map((guest) =>
      guest.guestId === guestId ? { ...guest, ...patch } : guest,
    ),
  });
}

export function removeGuests(plan: Plan, guestIds: string[]): Plan {
  const gone = new Set(guestIds);
  const { guests, assignments, rules } = plan.snapshot;
  return withSnapshot(plan, {
    guests: guests.filter((guest) => !gone.has(guest.guestId)),
    assignments: assignments.filter(({ guestId }) => !gone.has(guestId)),
    rules: rules.filter((rule) => !guestsIn(rule).some((id) => gone.has(id))),
  });
}

export const guestsIn = (rule: Rule): string[] =>
  rule.type === "LOCK" ? [rule.guestId] : [rule.guestA, rule.guestB];

/** Seats a guest by hand. Anyone already in that seat takes the guest's old one. */
export function seatGuest(plan: Plan, guestId: string, seatId: string | null): Plan {
  const { assignments } = plan.snapshot;
  const from = assignments.find((item) => item.guestId === guestId)?.seatId;
  const other = assignments.find((item) => item.seatId === seatId && item.guestId !== guestId);
  return withSnapshot(plan, {
    assignments: [
      ...assignments.filter((item) => item.guestId !== guestId && item !== other),
      ...(seatId ? [{ guestId, seatId }] : []),
      ...(other && from ? [{ guestId: other.guestId, seatId: from }] : []),
    ],
  });
}

export function setRules(plan: Plan, rules: Rule[]): Plan {
  return withSnapshot(plan, { rules: rules.slice(0, LIMITS.rule) });
}

// ------------------------------------------------------------------ comparing

/** The API sorts its lists and leaves out empty wishes, so compare what is left. */
export function isSamePlan(a: Plan, b: Plan): boolean {
  return a === b || fingerprint(a) === fingerprint(b);
}

function fingerprint({ info, snapshot, layout }: Plan): string {
  const tidy = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(tidy).map((item) => JSON.stringify(item)).sort();
    }
    if (value === null || typeof value !== "object") return value;
    return Object.entries(value)
      .filter(([, item]) => item !== null && !(Array.isArray(item) && item.length === 0))
      .sort(([x], [y]) => (x < y ? -1 : 1))
      .map(([key, item]) => [key, tidy(item)]);
  };
  return JSON.stringify([info, snapshot, layout].map(tidy));
}
