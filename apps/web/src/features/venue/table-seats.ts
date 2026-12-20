import type {
  SeatDTO,
  TableShape,
  VenueLayoutDTO,
} from "@/lib/api/generated";

/** How far a chair and its guest reach out from the table edge, in metres. */
export const CHAIR_DEPTH = 0.55;

/** A chair's place relative to its table. At `rotationY: 0` it faces +z. */
export type SeatPlace = { x: number; z: number; rotationY: number };

type TableSize = { shape: TableShape; width: number; depth: number };

/** Spreads chairs around a table, or along a row that has no table top. */
export function arrangeSeats(table: TableSize, count: number): SeatPlace[] {
  const reach = CHAIR_DEPTH / 2;
  switch (table.shape) {
    case "ROUND":
      return Array.from({ length: count }, (_, i) => {
        const turn = i / count;
        const radius = table.width / 2 + reach;
        return {
          x: toMillimetre(Math.sin(turn * Math.PI * 2) * radius),
          z: toMillimetre(-Math.cos(turn * Math.PI * 2) * radius),
          rotationY: toMillimetre((360 - turn * 360) % 360),
        };
      });
    case "RECTANGLE": {
      const far = Math.ceil(count / 2);
      const z = toMillimetre(table.depth / 2 + reach);
      return [
        ...alongEdge(table.width, far).map((x) => ({ x, z: -z, rotationY: 0 })),
        ...alongEdge(table.width, count - far).map((x) => ({
          x,
          z,
          rotationY: 180,
        })),
      ];
    }
    case "ROW":
      return alongEdge(table.width, count).map((x) => ({
        x,
        z: 0,
        rotationY: 180,
      }));
  }
}

export type PlacedSeat = SeatDTO & SeatPlace;

/** Where each seat stands in the hall, after its table has been moved and turned. */
export function placeSeats(
  layout: VenueLayoutDTO,
  seats: SeatDTO[],
): PlacedSeat[] {
  const tables = new Map(layout.tables.map((t) => [t.tableId, t.placement]));
  const places = new Map(layout.seats.map((s) => [s.seatId, s]));
  return seats.flatMap((seat) => {
    const table = tables.get(seat.tableId);
    const place = places.get(seat.seatId);
    if (!table || !place) return [];
    const turn = (table.rotationY * Math.PI) / 180;
    return {
      ...seat,
      x: table.x + place.x * Math.cos(turn) + place.z * Math.sin(turn),
      z: table.z - place.x * Math.sin(turn) + place.z * Math.cos(turn),
      rotationY: table.rotationY + place.rotationY,
    };
  });
}

/** Evenly spaced offsets from the middle of an edge. */
function alongEdge(edge: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) =>
    toMillimetre((edge / count) * (i + 0.5) - edge / 2),
  );
}

/** The API stores three decimals, so round the same way before comparing. */
export function toMillimetre(value: number): number {
  return Math.round(value * 1000) / 1000 + 0;
}
