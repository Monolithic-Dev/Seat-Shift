"use client";

import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  Euler,
  MathUtils,
  Matrix4,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from "three";

import type { Theme } from "@/features/theme/theme";
import type { PlacementDTO } from "@/lib/api/generated";

export const COLORS = {
  light: {
    floor: "#dfe9e5",
    wall: "#b9cbc4",
    cloth: "#ffffff",
    vip: "#f6dcae",
    chair: "#b98a5c",
    accessible: "#2f7dc0",
    guest: "#3f9a80",
    head: "#f0d3ae",
    fixture: "#8ba39a",
    danceFloor: "#c9a77c",
    service: "#e29a4c",
    closed: "#a9b5b0",
    tool: "#155d9b",
    zone: "#0f5b4a",
    label: "#ffffff",
    labelText: "#10261f",
    sky: 2.1,
    sun: 2.2,
  },
  dark: {
    floor: "#24423a",
    wall: "#35584d",
    cloth: "#e4d8c4",
    vip: "#e8b96d",
    chair: "#80603f",
    accessible: "#5aa7e6",
    guest: "#4fb094",
    head: "#d9b88f",
    fixture: "#5d7a70",
    danceFloor: "#8a6a45",
    service: "#d08a42",
    closed: "#4a5c55",
    tool: "#8cc8ff",
    zone: "#9fe0cb",
    label: "#10211b",
    labelText: "#ebf4f0",
    sky: 1.7,
    sun: 1.5,
  },
} satisfies Record<Theme, Record<string, string | number>>;

export type Palette = (typeof COLORS)[Theme];

export type Place = { x: number; y: number; z: number; rotationY: number } & Partial<
  Pick<PlacementDTO, "width" | "height" | "depth">
>;

export function toMatrix(place: Place): Matrix4 {
  const { x, y, z, rotationY, width = 1, height = 1, depth = 1 } = place;
  return new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(0, MathUtils.degToRad(rotationY), 0)),
    new Vector3(width, height, depth),
  );
}

export type Press = (index: number, event: ThreeEvent<PointerEvent>) => void;

/** Calls `onPress` with the place that was pressed, and nothing behind it. */
export function pressHandlers(onPress?: Press) {
  if (!onPress) return {};
  return {
    onPointerDown: (event: ThreeEvent<PointerEvent>) => {
      if (event.instanceId === undefined || event.button !== 0) return;
      event.stopPropagation();
      onPress(event.instanceId, event);
    },
    onClick: (event: ThreeEvent<MouseEvent>) => event.stopPropagation(),
  };
}

type InstancesProps = {
  geometry: BufferGeometry;
  color: string;
  /** One for each place, when they differ. */
  colors?: string[];
  places: Place[];
  onPress?: Press;
};

/** Draws one shape in many places at once, which keeps 200 seats fast. */
export function Instances({ geometry, color, colors, places, onPress }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((three) => three.invalidate);

  useLayoutEffect(() => {
    const { current } = mesh;
    if (!current) return;
    places.forEach((place, i) => {
      current.setMatrixAt(i, toMatrix(place));
      current.setColorAt(i, new Color(colors?.[i] ?? color));
    });
    current.instanceMatrix.needsUpdate = true;
    if (current.instanceColor) current.instanceColor.needsUpdate = true;
    current.computeBoundingSphere();
    invalidate();
  });

  if (places.length === 0) return null;
  return (
    <instancedMesh
      // The number of instances is fixed when the mesh is made.
      key={places.length}
      ref={mesh}
      args={[geometry, undefined, places.length]}
      castShadow
      receiveShadow
      dispose={null}
      {...pressHandlers(onPress)}
    >
      <meshStandardMaterial roughness={0.75} />
    </instancedMesh>
  );
}

type LabelProps = {
  text: string;
  /** Height in metres. */
  size: number;
  position: [number, number, number];
  palette: Palette;
};

export function Label({ text, size, position, palette }: LabelProps) {
  const { texture, aspect } = useMemo(
    () => drawLabel(text, palette.label, palette.labelText),
    [text, palette],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={position} scale={[size * aspect, size, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  );
}

const LABEL_HEIGHT = 64;

function drawLabel(text: string, background: string, color: string) {
  const font = `600 36px system-ui, sans-serif`;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (context) {
    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width) + LABEL_HEIGHT;
    canvas.height = LABEL_HEIGHT;
    context.fillStyle = background;
    context.roundRect(0, 0, canvas.width, LABEL_HEIGHT, LABEL_HEIGHT / 2);
    context.fill();
    // Resizing a canvas clears its font.
    context.font = font;
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, LABEL_HEIGHT / 2 + 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: canvas.width / canvas.height };
}
