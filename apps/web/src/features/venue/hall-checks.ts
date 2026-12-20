import { isInside, listExits, listObstacles, overlaps } from "./footprint";
import { CHAIR_WIDTH, seatsAt, type Plan, type Selection } from "./plan";

export type Warning = { id: string; message: string; ref: Selection };

/** Things that would not work in a real hall. They do not stop a save. */
export function checkHall(plan: Plan): Warning[] {
  const { hall, tables } = plan.layout;
  const obstacles = listObstacles(plan);
  const warn = (message: string, ref: Selection): Warning => ({ id: message, message, ref });

  const clashes = obstacles.flatMap((a, i) =>
    obstacles
      .slice(i + 1)
      .filter((b) => overlaps(a, b))
      .map((b) => warn(`${a.label} and ${b.label} are too close together.`, b.ref)),
  );
  const outside = obstacles
    .filter((item) => !isInside(hall, item))
    .map((item) => warn(`${item.label} reaches outside the hall.`, item.ref));
  const blocked = listExits(plan).flatMap((exit) =>
    obstacles
      .filter((item) => overlaps(exit, item))
      .map((item) => warn(`${item.label} blocks ${exit.label}.`, item.ref)),
  );
  const cramped = tables.flatMap(({ tableId, shape, placement }) => {
    const chairs = seatsAt(plan, tableId).length;
    const edge = {
      ROUND: Math.PI * (placement.width + 0.55),
      RECTANGLE: placement.width * 2,
      ROW: placement.width,
    }[shape];
    const perSide = shape === "RECTANGLE" ? Math.ceil(chairs / 2) * 2 : chairs;
    const label = plan.snapshot.tables.find((t) => t.tableId === tableId)?.label;
    return edge / perSide < CHAIR_WIDTH - 0.001
      ? warn(`${label} is too small for ${chairs} chairs.`, { kind: "table", id: tableId })
      : [];
  });
  return [...blocked, ...outside, ...clashes, ...cramped];
}
