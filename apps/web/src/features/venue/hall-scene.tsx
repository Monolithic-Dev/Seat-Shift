"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  MathUtils,
  Matrix4,
  NeutralToneMapping,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { SHAPES } from "@/features/landing/venue-models";
import type { Theme } from "@/features/theme/theme";
import type {
  HallDTO,
  PlacementDTO,
  SnapshotDTO,
  StructureType,
  VenueLayoutDTO,
} from "@/lib/api/generated";

import { placeSeats } from "./table-seats";

const COLORS = {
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
    zone: "#9fe0cb",
    label: "#10211b",
    labelText: "#ebf4f0",
    sky: 1.7,
    sun: 1.5,
  },
} satisfies Record<Theme, Record<string, string | number>>;

type Palette = (typeof COLORS)[Theme];

/** One metre in every direction and standing on the floor. Placements stretch them. */
const UNIT_BOX = new BoxGeometry().translate(0, 0.5, 0);
const UNIT_ROUND = new CylinderGeometry(0.5, 0.5, 1, 40).translate(0, 0.5, 0);
/** The shared chair faces -z. A saved seat that is not turned faces +z. */
const CHAIR = SHAPES.chair.clone().rotateY(Math.PI);
const CHAIR_SEAT = 0.5;

const FIELD_OF_VIEW = 35;

type HallSceneProps = {
  layout: VenueLayoutDTO;
  snapshot: SnapshotDTO;
  theme: Theme;
};

/** The saved hall, to look around in. Units are metres. */
export default function HallScene({ layout, snapshot, theme }: HallSceneProps) {
  const palette = COLORS[theme];
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      // Nothing moves by itself, so draw only when the view or the hall changes.
      frameloop="demand"
      camera={{ fov: FIELD_OF_VIEW, near: 0.5, far: 600 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
      }}
    >
      <CameraControls hall={layout.hall} />
      <Lights hall={layout.hall} palette={palette} />
      <Hall hall={layout.hall} palette={palette} />
      <Objects layout={layout} palette={palette} />
      <Seating layout={layout} snapshot={snapshot} palette={palette} />
      <Labels layout={layout} snapshot={snapshot} palette={palette} />
    </Canvas>
  );
}

/** Starts with the whole hall in view. Drag to turn, scroll to zoom. */
function CameraControls({ hall: { width, depth } }: { hall: HallDTO }) {
  const camera = useThree((three) => three.camera);
  const canvas = useThree((three) => three.gl.domElement);
  const invalidate = useThree((three) => three.invalidate);
  const aspect = useThree((three) => three.size.width / three.size.height);

  useEffect(() => {
    const halfView = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const distance =
      Math.hypot(width, depth) / 2 / (halfView * Math.min(1.1, aspect));
    camera.position.set(0.28, 0.75, 0.75).setLength(distance);

    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = 3;
    controls.maxDistance = distance * 2;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    const redraw = () => invalidate();
    controls.addEventListener("change", redraw);
    controls.update();
    redraw();
    return () => controls.dispose();
  }, [camera, canvas, invalidate, aspect, width, depth]);

  return null;
}

type PartProps = { hall: HallDTO; palette: Palette };

function Lights({ hall: { width, depth }, palette }: PartProps) {
  const reach = Math.hypot(width, depth) / 2 + 1;
  return (
    <>
      <hemisphereLight args={["#f2fbff", "#b6c9c1", palette.sky]} />
      <directionalLight
        position={[-reach * 0.5, reach * 1.4, reach * 0.4]}
        color="#fff3df"
        intensity={palette.sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.05}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-reach, reach, reach, -reach, 0.1, reach * 4]}
        />
      </directionalLight>
    </>
  );
}

const WALL = 0.2;
/** Low enough to look over. The real height is in the details. */
const WALL_HEIGHT = 0.5;

function Hall({ hall: { width, depth }, palette }: PartProps) {
  const outside = { y: 0, height: WALL_HEIGHT, rotationY: 0 };
  const side = { ...outside, z: 0, width: WALL, depth: depth + WALL * 2 };
  const end = { ...outside, x: 0, width, depth: WALL };
  return (
    <>
      <mesh position-y={-0.05} receiveShadow>
        <boxGeometry args={[width, 0.1, depth]} />
        <meshStandardMaterial color={palette.floor} roughness={0.9} />
      </mesh>
      <Instances
        geometry={UNIT_BOX}
        color={palette.wall}
        places={[
          { ...side, x: -(width + WALL) / 2 },
          { ...side, x: (width + WALL) / 2 },
          { ...end, z: -(depth + WALL) / 2 },
          { ...end, z: (depth + WALL) / 2 },
        ]}
      />
    </>
  );
}

type LayoutProps = { layout: VenueLayoutDTO; palette: Palette };

function Objects({ layout, palette }: LayoutProps) {
  const { tables, structures, services, zones } = layout;
  const solid = structures.filter(({ type }) => type !== "DANCE_FLOOR");
  const tops = tables.filter(({ shape }) => shape !== "ROW");
  return (
    <>
      {zones.map(({ zoneId, placement }, i) => (
        <mesh
          key={zoneId}
          // Zones may overlap, so each lies a little above the last.
          position={[placement.x, 0.01 + i * 0.004, placement.z]}
          rotation={[-Math.PI / 2, 0, MathUtils.degToRad(placement.rotationY)]}
        >
          <planeGeometry args={[placement.width, placement.depth]} />
          <meshBasicMaterial
            color={palette.zone}
            transparent
            opacity={0.1}
            depthWrite={false}
          />
        </mesh>
      ))}
      <Instances
        geometry={UNIT_BOX}
        color={palette.danceFloor}
        places={placementsOf(
          structures.filter(({ type }) => type === "DANCE_FLOOR"),
        )}
      />
      <Instances
        geometry={UNIT_BOX}
        color={palette.fixture}
        places={placementsOf(solid)}
      />
      <Instances
        geometry={UNIT_BOX}
        color={palette.service}
        places={placementsOf(services)}
      />
      {(["ROUND", "RECTANGLE"] as const).map((shape) => {
        const group = tops.filter((table) => table.shape === shape);
        return (
          <Instances
            key={shape}
            geometry={shape === "ROUND" ? UNIT_ROUND : UNIT_BOX}
            color={palette.cloth}
            colors={group.map(({ category }) =>
              category === "VIP" ? palette.vip : palette.cloth,
            )}
            places={placementsOf(group)}
          />
        );
      })}
    </>
  );
}

const placementsOf = (objects: { placement: PlacementDTO }[]) =>
  objects.map(({ placement }) => placement);

type SeatingProps = LayoutProps & { snapshot: SnapshotDTO };

function Seating({ layout, snapshot, palette }: SeatingProps) {
  const tables = new Map(
    layout.tables.map((t) => [t.tableId, t.placement.y]),
  );
  const seats = placeSeats(layout, snapshot.seats).map((seat) => ({
    ...seat,
    y: tables.get(seat.tableId) ?? 0,
  }));
  const taken = new Set(snapshot.assignments.map(({ seatId }) => seatId));
  const guests = seats
    .filter(({ seatId }) => taken.has(seatId))
    .map((seat) => ({ ...seat, y: seat.y + CHAIR_SEAT }));
  return (
    <>
      <Instances
        geometry={CHAIR}
        color={palette.chair}
        colors={seats.map(({ accessible }) =>
          accessible ? palette.accessible : palette.chair,
        )}
        places={seats}
      />
      <Instances geometry={SHAPES.body} color={palette.guest} places={guests} />
      <Instances geometry={SHAPES.head} color={palette.head} places={guests} />
    </>
  );
}

type Place = { x: number; y: number; z: number; rotationY: number } & Partial<
  Pick<PlacementDTO, "width" | "height" | "depth">
>;

type InstancesProps = {
  geometry: BufferGeometry;
  color: string;
  /** One for each place, when they differ. */
  colors?: string[];
  places: Place[];
};

/** Draws one shape in many places at once, which keeps 200 seats fast. */
function Instances({ geometry, color, colors, places }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((three) => three.invalidate);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new Matrix4();
    places.forEach((place, i) => {
      const { x, y, z, rotationY, width = 1, height = 1, depth = 1 } = place;
      matrix.compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(
          new Euler(0, MathUtils.degToRad(rotationY), 0),
        ),
        new Vector3(width, height, depth),
      );
      mesh.current?.setMatrixAt(i, matrix);
      mesh.current?.setColorAt(i, new Color(colors?.[i] ?? color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) {
      mesh.current.instanceColor.needsUpdate = true;
    }
    mesh.current.computeBoundingSphere();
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
    >
      <meshStandardMaterial roughness={0.75} />
    </instancedMesh>
  );
}

/** Doors are easy to tell apart without their full names. */
const SHORT_LABEL: Partial<Record<StructureType, string>> = {
  EMERGENCY_EXIT: "Exit",
};

function Labels({ layout, snapshot, palette }: SeatingProps) {
  const names = new Map(snapshot.tables.map((t) => [t.tableId, t.label]));
  const items = [
    ...layout.tables.map(({ tableId, shape, placement }) => ({
      id: tableId,
      text: names.get(tableId) ?? tableId,
      size: 0.42,
      placement,
      // Above the heads of guests in a row.
      lift: shape === "ROW" ? 1 : 0.5,
    })),
    ...layout.structures.map(({ structureId, type, label, placement }) => ({
      id: structureId,
      text: SHORT_LABEL[type] ?? label,
      size: 0.6,
      placement,
      lift: 0.6,
    })),
    ...layout.services.map(({ serviceId, label, placement }) => ({
      id: serviceId,
      text: label,
      size: 0.6,
      placement,
      lift: 0.6,
    })),
  ];
  return items.map(({ id, text, size, placement: { x, y, z, height }, lift }) => (
    <Label
      key={id}
      text={text}
      size={size}
      position={[x, y + height + lift, z]}
      palette={palette}
    />
  ));
}

type LabelProps = {
  text: string;
  /** Height in metres. */
  size: number;
  position: [number, number, number];
  palette: Palette;
};

function Label({ text, size, position, palette }: LabelProps) {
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
