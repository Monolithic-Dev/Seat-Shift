import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Theme } from "@/features/theme/theme";

/** Shapes and paint for the room. One copy is shared by every table and seat. */

export const PLATFORM_RADIUS = 7.4;
export const TABLE_HEIGHT = 0.82;
export const SEAT_HEIGHT = 0.5;
export const POLE_HEIGHT = 3.3;
export const GUEST_HEIGHT = 0.86;

type Paint = {
  material: MeshStandardMaterial;
  colors: Record<Theme, Color>;
  glow?: Record<Theme, number>;
};

function paint(
  light: string,
  dark: string,
  options: { roughness?: number; metalness?: number; glow?: Record<Theme, number> } = {},
): Paint {
  const { glow, roughness = 0.75, metalness = 0 } = options;
  return {
    material: new MeshStandardMaterial({
      color: light,
      roughness,
      metalness,
      ...(glow && { emissive: "#ffb765", emissiveIntensity: glow.light }),
    }),
    colors: { light: new Color(light), dark: new Color(dark) },
    glow,
  };
}

export const PAINT = {
  floor: paint("#dfe9e5", "#24423a", { roughness: 0.9 }),
  rim: paint("#0f5b4a", "#17483b", { roughness: 0.6 }),
  brass: paint("#d99a4e", "#c98f4c", { roughness: 0.35, metalness: 0.45 }),
  cloth: paint("#ffffff", "#e9dcc6", { roughness: 0.95 }),
  chair: paint("#c08a55", "#7d5836", { roughness: 0.6 }),
  leaf: paint("#3d8a6c", "#2f6b54"),
  wax: paint("#fff3df", "#ffe2b8", { glow: { light: 0, dark: 0.35 } }),
  bulb: paint("#fff4e0", "#ffd9a0", { glow: { light: 0.25, dark: 3.2 } }),
  wire: paint("#6f857d", "#4a6459"),
  head: paint("#f0d3ae", "#d9b88f", { roughness: 0.55 }),
} satisfies Record<string, Paint>;

PAINT.cloth.material.side = DoubleSide;

/** Fades every material toward the theme. `amount` is 0 to 1. */
export function fadePaint(theme: Theme, amount: number): void {
  for (const { material, colors, glow } of Object.values<Paint>(PAINT)) {
    material.color.lerp(colors[theme], amount);
    if (glow) {
      material.emissiveIntensity +=
        (glow[theme] - material.emissiveIntensity) * amount;
    }
  }
}

export const GUEST_COLORS = [
  "#3f9a80",
  "#6496c4",
  "#a27fb0",
  "#e0b36c",
  "#7db3ad",
].map((color) => new Color(color));

export const TOGETHER_COLOR = new Color("#f4623f");

const lathe = (points: [number, number][], segments = 40) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    segments,
  );

/** A round cloth that hangs in folds. */
function createCloth(): BufferGeometry {
  const geometry = lathe(
    // From the hem up, so the surface faces out.
    [
      [1.08, 0.04],
      [1.06, 0.2],
      [1.03, 0.4],
      [1.01, 0.6],
      [1, TABLE_HEIGHT - 0.06],
      [0.97, TABLE_HEIGHT - 0.015],
      [0.9, TABLE_HEIGHT],
      [0, TABLE_HEIGHT],
    ],
    96,
  );
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const drop = Math.max(0, TABLE_HEIGHT - 0.06 - y) / TABLE_HEIGHT;
    const fold = 1 + Math.sin(Math.atan2(x, z) * 14) * 0.055 * drop;
    position.setXYZ(i, x * fold, y, z * fold);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Faces -z, toward the table. */
function createChair(): BufferGeometry {
  const parts: BufferGeometry[] = [
    new CylinderGeometry(0.27, 0.25, 0.06, 28).translate(0, SEAT_HEIGHT - 0.03, 0),
    // The back rail curves around the guest.
    new TorusGeometry(0.27, 0.028, 10, 24, Math.PI)
      .rotateX(Math.PI / 2)
      .translate(0, SEAT_HEIGHT + 0.4, 0),
  ];
  for (const angle of [0.12, 0.31, 0.5, 0.69, 0.88]) {
    parts.push(
      new CylinderGeometry(0.014, 0.014, 0.4, 8).translate(
        Math.cos(angle * Math.PI) * 0.265,
        SEAT_HEIGHT + 0.2,
        Math.sin(angle * Math.PI) * 0.265,
      ),
    );
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    parts.push(
      new CylinderGeometry(0.022, 0.016, SEAT_HEIGHT, 8).translate(
        x * 0.16,
        SEAT_HEIGHT / 2,
        z * 0.16,
      ),
    );
  }
  return mergeGeometries(parts);
}

/** A few leaf clusters around a candle. */
function createLeaves(): BufferGeometry {
  return mergeGeometries(
    Array.from({ length: 9 }, (_, i) => {
      const angle = (i / 9) * Math.PI * 2;
      return new SphereGeometry(0.075, 8, 6)
        .scale(1.5, 0.5, 0.8)
        .rotateY(-angle)
        .translate(Math.cos(angle) * 0.17, 0.035, Math.sin(angle) * 0.17);
    }),
  );
}

export const SHAPES = {
  platform: new CylinderGeometry(PLATFORM_RADIUS, PLATFORM_RADIUS, 0.16, 128),
  platformBase: new CylinderGeometry(
    PLATFORM_RADIUS + 0.12,
    PLATFORM_RADIUS - 0.15,
    0.34,
    128,
  ),
  inlay: new TorusGeometry(PLATFORM_RADIUS - 0.35, 0.025, 8, 160).rotateX(
    Math.PI / 2,
  ),
  cloth: createCloth(),
  chair: createChair(),
  leaves: createLeaves(),
  candle: new CylinderGeometry(0.05, 0.05, 0.26, 16),
  flame: new SphereGeometry(0.035, 12, 10).scale(0.8, 1.8, 0.8),
  body: lathe([
    [0, 0],
    [0.17, 0],
    [0.2, 0.03],
    [0.205, 0.12],
    [0.17, 0.34],
    [0.11, 0.5],
    [0.07, 0.55],
    [0, 0.56],
  ]),
  head: new SphereGeometry(0.17, 28, 20).translate(0, 0.69, 0),
  marker: new TorusGeometry(0.36, 0.035, 10, 48).rotateX(Math.PI / 2),
  pole: new CylinderGeometry(0.035, 0.045, POLE_HEIGHT, 12),
  poleFoot: new BoxGeometry(0.3, 0.08, 0.3),
  bulb: new SphereGeometry(0.06, 14, 10),
};

const POLE_COUNT = 5;
const BULBS_PER_WIRE = 9;
/** The poles stand behind the tables as the room opens, so none block them. */
const POLE_ARC = { start: Math.PI * 0.52, length: Math.PI * 1.14 };

export const POLES = Array.from({ length: POLE_COUNT }, (_, i) => {
  const angle = POLE_ARC.start + (i / (POLE_COUNT - 1)) * POLE_ARC.length;
  const radius = PLATFORM_RADIUS - 0.75;
  return new Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
});

/** Lights strung from pole to pole. */
const WIRES = POLES.slice(0, -1).map((pole, i) => {
  const next = POLES[i + 1];
  const points = Array.from({ length: 13 }, (_, step) => {
    const t = step / 12;
    const sag = 4 * t * (1 - t) * 0.75;
    return new Vector3()
      .lerpVectors(pole, next, t)
      .setY(POLE_HEIGHT - 0.05 - sag);
  });
  return new CatmullRomCurve3(points);
});

export const WIRE_SHAPE = mergeGeometries(
  WIRES.map((curve) => new TubeGeometry(curve, 40, 0.011, 5)),
);

export const BULBS = WIRES.flatMap((curve) =>
  Array.from({ length: BULBS_PER_WIRE }, (_, i) =>
    curve
      .getPoint((i + 0.5) / BULBS_PER_WIRE)
      .add(new Vector3(0, -0.07, 0)),
  ),
);
