import { describe, expect, it } from "vitest";

import {
  layoutRoom,
  ROOM_LENGTH,
  ROOM_WIDTH,
  SEAT_RADIUS,
  TEMPLATES,
  type TemplateId,
} from "./room-layout";

const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

describe.each(TEMPLATE_IDS)("%s template", (template) => {
  const { defaults, size } = TEMPLATES[template];

  it("keeps every seat inside the room and clear of the others", () => {
    for (const width of [ROOM_WIDTH.min, defaults.width, ROOM_WIDTH.max]) {
      for (const length of [ROOM_LENGTH.min, defaults.length, ROOM_LENGTH.max]) {
        for (const tableSize of [size.min, defaults.size, size.max]) {
          const { seats } = layoutRoom({
            template,
            width,
            length,
            size: tableSize,
          });
          expect(seats.length).toBeGreaterThan(0);
          seats.forEach((seat, i) => {
            expect(seat.x).toBeGreaterThan(SEAT_RADIUS);
            expect(seat.x).toBeLessThan(width - SEAT_RADIUS);
            expect(seat.y).toBeGreaterThan(SEAT_RADIUS);
            expect(seat.y).toBeLessThan(length - SEAT_RADIUS);
            const closest = Math.min(
              ...seats
                .slice(i + 1, i + 60)
                .map((other) => Math.hypot(other.x - seat.x, other.y - seat.y)),
            );
            expect(closest).toBeGreaterThan(SEAT_RADIUS * 2);
          });
        }
      }
    }
  });

  it("never loses seats when the room grows", () => {
    const room = { template, ...defaults };
    const seatsAt = (width: number) => layoutRoom({ ...room, width }).seats.length;
    for (let width = ROOM_WIDTH.min; width < ROOM_WIDTH.max; width++) {
      expect(seatsAt(width + 1)).toBeGreaterThanOrEqual(seatsAt(width));
    }
  });
});

it("seats eight at a 1.5 m round table and ten at 1.8 m", () => {
  const seatsPerTable = (size: number) => {
    const { seats, tables } = layoutRoom({
      template: "banquet",
      width: 16,
      length: 12,
      size,
    });
    return seats.length / tables.length;
  };
  expect(seatsPerTable(1.5)).toBe(8);
  expect(seatsPerTable(1.8)).toBe(10);
});
