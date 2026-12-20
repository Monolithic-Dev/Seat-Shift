"use client";

import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  MathUtils,
  NeutralToneMapping,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { SHAPES } from "@/features/landing/venue-models";
import type { Theme } from "@/features/theme/theme";
import type {
  EnvironmentDTO,
  HallDTO,
  SnapshotDTO,
  StructureType,
  VenueLayoutDTO,
} from "@/lib/api/generated";

import { CONDITION_COLOR, describeSeats, type Condition } from "./conditions";
import { isSame, type ObjectKind, type Selection } from "./plan";
import { Guests } from "./scene-guests";
import { COLORS, Instances, Label, type Palette, type Press } from "./scene-parts";
import {
  dragSelection,
  DropTarget,
  SelectionTools,
  useFloorDrag,
  type SceneEditor,
} from "./scene-tools";
import { placeSeats } from "./table-seats";

/** One metre in every direction and standing on the floor. Placements stretch them. */
const UNIT_BOX = new BoxGeometry().translate(0, 0.5, 0);
const UNIT_ROUND = new CylinderGeometry(0.5, 0.5, 1, 40).translate(0, 0.5, 0);
/** The shared chair faces -z. A saved seat that is not turned faces +z. */
const CHAIR = SHAPES.chair.clone().rotateY(Math.PI);
const CHAIR_SEAT = 0.5;

const FIELD_OF_VIEW = 35;

/** Change `id` to bring the whole hall back into view. */
export type CameraView = { from: "side" | "above"; id: number };

export type HallSceneProps = {
  layout: VenueLayoutDTO;
  snapshot: SnapshotDTO;
  theme: Theme;
  view: CameraView;
  selected?: Selection | null;
  onSelect: (selection: Selection | null) => void;
  /** Leave out for a hall that can only be looked at. */
  editor?: SceneEditor;
  /** Colours the floor and the chairs by one condition. */
  condition?: Condition | null;
  /** Chairs and guests to point out, by their IDs. */
  seatMarks?: Map<string, string>;
  guestMarks?: Map<string, string>;
};

/** The hall in 3D. Units are metres. */
export default function HallScene(props: HallSceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      // Draw only when the view or the hall changes.
      frameloop="demand"
      camera={{ fov: FIELD_OF_VIEW, near: 0.5, far: 600 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
      }}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Room {...props} />
    </Canvas>
  );
}

function Room({
  layout,
  snapshot,
  theme,
  view,
  selected = null,
  onSelect,
  editor,
  condition = null,
  seatMarks,
  guestMarks,
}: HallSceneProps) {
  const palette = COLORS[theme];
  const startDrag = useFloorDrag();

  function press(ref: Selection, event: ThreeEvent<PointerEvent>) {
    onSelect(ref);
    const drag = editor && dragSelection({ layout, snapshot }, ref, editor);
    if (drag) startDrag(event, drag);
  }

  /** The first press on a chair picks its table, and the next one the chair. */
  function pressSeat(seatId: string, event: ThreeEvent<PointerEvent>) {
    const tableOf = (id: string) =>
      snapshot.seats.find((seat) => seat.seatId === id)?.tableId;
    const tableId = tableOf(seatId);
    const isOpen =
      (selected?.kind === "table" && selected.id === tableId) ||
      (selected?.kind === "seat" && tableOf(selected.id) === tableId);
    press(
      isOpen || !tableId ? { kind: "seat", id: seatId } : { kind: "table", id: tableId },
      event,
    );
  }

  const tableHeight = new Map(layout.tables.map((t) => [t.tableId, t.placement.y]));
  const seats = placeSeats(layout, snapshot.seats).map((seat) => ({
    ...seat,
    y: tableHeight.get(seat.tableId) ?? 0,
  }));
  const seatById = new Map(seats.map((seat) => [seat.seatId, seat]));
  const guests = snapshot.assignments.flatMap(({ guestId, seatId }) => {
    const seat = seatById.get(seatId);
    if (!seat) return [];
    const { x, y, z, rotationY } = seat;
    return { guestId, seatId, place: { x, y: y + CHAIR_SEAT, z, rotationY } };
  });
  const comfort = condition ? describeSeats(layout, snapshot) : null;
  const entrance = layout.structures.find(({ type }) => type === "ENTRANCE")?.placement;
  const { hall } = layout;

  return (
    <>
      <CameraControls hall={hall} view={view} />
      <Lights hall={hall} palette={palette} />
      <Hall hall={hall} palette={palette} condition={condition} />
      <Zones
        layout={layout}
        palette={palette}
        condition={condition}
        selected={selected}
        onSelect={onSelect}
        onPress={press}
      />
      <Objects layout={layout} palette={palette} onPress={press} />
      <Instances
        geometry={CHAIR}
        color={palette.chair}
        colors={seats.map(({ seatId, accessible, usable }) => {
          const value = condition && comfort?.get(seatId)?.environment[condition];
          if (seatMarks?.has(seatId)) return seatMarks.get(seatId)!;
          if (value) return CONDITION_COLOR[value];
          if (!usable) return palette.closed;
          return accessible ? palette.accessible : palette.chair;
        })}
        places={seats}
        onPress={(i, event) => pressSeat(seats[i].seatId, event)}
      />
      <Guests
        guests={guests}
        palette={palette}
        marks={guestMarks}
        door={{ x: entrance?.x ?? 0, z: entrance?.z ?? hall.depth / 2 }}
        onPress={(i, event) => pressSeat(guests[i].seatId, event)}
      />
      <Labels layout={layout} snapshot={snapshot} palette={palette} showZones={condition !== null} />
      <SelectionTools
        layout={layout}
        snapshot={snapshot}
        selected={selected}
        editor={editor}
        palette={palette}
      />
      {editor && <DropTarget editor={editor} />}
    </>
  );
}

/** Starts with the whole hall in view. Drag to turn, scroll to zoom. */
function CameraControls({ hall, view }: { hall: HallDTO; view: CameraView }) {
  const camera = useThree((three) => three.camera);
  const canvas = useThree((three) => three.gl.domElement);
  const invalidate = useThree((three) => three.invalidate);
  const get = useThree((three) => three.get);
  const set = useThree((three) => three.set);

  useEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = 3;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    // Moving sideways slides along the floor.
    controls.screenSpacePanning = false;
    const redraw = () => invalidate();
    controls.addEventListener("change", redraw);
    set({ controls });
    return () => controls.dispose();
  }, [camera, canvas, invalidate, set]);

  useEffect(() => {
    // Read once: resizing the hall must not move the camera away from the handle.
    const { size } = get();
    const controls = get().controls as OrbitControls | null;
    if (!controls) return;
    const halfView = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const aspect = size.width / size.height;
    const distance =
      view.from === "side"
        ? Math.hypot(hall.width, hall.depth) / 2 / (halfView * Math.min(1.1, aspect))
        : (Math.max(hall.depth, hall.width / aspect) / 2 / halfView) * 1.15;
    controls.maxDistance = Math.max(60, distance * 2.5);
    controls.target.set(0, 0, 0);
    // Straight down has no "up", so lean a little.
    const [x, y, z] = view.from === "side" ? [0.28, 0.75, 0.75] : [0, 1, 0.001];
    camera.position.set(x, y, z).setLength(distance);
    controls.update();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, get, invalidate, view]);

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
          // A new camera for a new size: its box is only read when it is made.
          key={Math.ceil(reach)}
          attach="shadow-camera"
          args={[-reach, reach, reach, -reach, 0.1, reach * 4]}
        />
      </directionalLight>
    </>
  );
}

const WALL = 0.2;
/** Low enough to look over. The real height is in the settings. */
const WALL_HEIGHT = 0.5;

const colorOf = (environment: EnvironmentDTO, condition: Condition | null) => {
  const value = condition && environment[condition];
  return value ? CONDITION_COLOR[value] : null;
};

function Hall({
  hall: { width, depth, environment },
  palette,
  condition,
}: PartProps & { condition: Condition | null }) {
  const outside = { y: 0, height: WALL_HEIGHT, rotationY: 0 };
  const side = { ...outside, z: 0, width: WALL, depth: depth + WALL * 2 };
  const end = { ...outside, x: 0, width, depth: WALL };
  return (
    <>
      <mesh position-y={-0.05} scale={[width, 0.1, depth]} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial
          color={colorOf(environment, condition) ?? palette.floor}
          roughness={0.9}
        />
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

type PressObject = (ref: Selection, event: ThreeEvent<PointerEvent>) => void;

type LayoutProps = { layout: VenueLayoutDTO; palette: Palette };

type ZonesProps = LayoutProps & {
  condition: Condition | null;
  selected: Selection | null;
  onSelect: (selection: Selection) => void;
  onPress: PressObject;
};

function Zones({ layout, palette, condition, selected, onSelect, onPress }: ZonesProps) {
  // The smallest area decides, so it lies on top.
  const zones = [...layout.zones].sort(
    (a, b) =>
      b.placement.width * b.placement.depth - a.placement.width * a.placement.depth,
  );
  return zones.map(({ zoneId, placement, environment }, i) => {
    const color = colorOf(environment, condition);
    const ref = { kind: "zone" as const, id: zoneId };
    const isSelected = isSame(selected, ref);
    if (condition && !color && !isSelected) return null;
    return (
      <mesh
        key={zoneId}
        position={[placement.x, 0.01 + i * 0.004, placement.z]}
        rotation={[-Math.PI / 2, 0, MathUtils.degToRad(placement.rotationY)]}
        scale={[placement.width, placement.depth, 1]}
        // Areas cover most of the floor. Until one is selected, dragging over it
        // turns the camera.
        onClick={(event) => {
          event.stopPropagation();
          if (event.delta <= 3) onSelect(ref);
        }}
        onPointerDown={(event) => {
          if (!isSelected || event.button !== 0) return;
          event.stopPropagation();
          onPress(ref, event);
        }}
      >
        <planeGeometry />
        <meshBasicMaterial
          color={color ?? palette.zone}
          transparent
          opacity={color ? 0.85 : isSelected ? 0.25 : 0.1}
          depthWrite={false}
        />
      </mesh>
    );
  });
}

function Objects({ layout, palette, onPress }: LayoutProps & { onPress: PressObject }) {
  const { tables, structures, services } = layout;
  const pressIn =
    (kind: ObjectKind, ids: string[]): Press =>
    (i, event) =>
      onPress({ kind, id: ids[i] }, event);
  const isFlat = (type: StructureType) => type === "DANCE_FLOOR" || type === "WALKWAY";

  return (
    <>
      {[true, false].map((flat) => {
        const group = structures.filter(({ type }) => isFlat(type) === flat);
        return (
          <Instances
            key={String(flat)}
            geometry={UNIT_BOX}
            color={flat ? palette.danceFloor : palette.fixture}
            places={group.map(({ placement }) => placement)}
            onPress={pressIn("structure", group.map((item) => item.structureId))}
          />
        );
      })}
      <Instances
        geometry={UNIT_BOX}
        color={palette.service}
        colors={services.map(({ open }) => (open ? palette.service : palette.closed))}
        places={services.map(({ placement }) => placement)}
        onPress={pressIn("service", services.map((item) => item.serviceId))}
      />
      {(["ROUND", "RECTANGLE"] as const).map((shape) => {
        const group = tables.filter((table) => table.shape === shape);
        return (
          <Instances
            key={shape}
            geometry={shape === "ROUND" ? UNIT_ROUND : UNIT_BOX}
            color={palette.cloth}
            colors={group.map(({ category }) =>
              category === "VIP" ? palette.vip : palette.cloth,
            )}
            places={group.map(({ placement }) => placement)}
            onPress={pressIn("table", group.map((item) => item.tableId))}
          />
        );
      })}
    </>
  );
}

/** Doors are easy to tell apart without their full names. */
const SHORT_LABEL: Partial<Record<StructureType, string>> = {
  EMERGENCY_EXIT: "Exit",
};

type LabelsProps = LayoutProps & { snapshot: SnapshotDTO; showZones: boolean };

function Labels({ layout, snapshot, palette, showZones }: LabelsProps) {
  const names = new Map(snapshot.tables.map((t) => [t.tableId, t.label]));
  const items = [
    ...layout.tables.map(({ tableId, shape, placement }) => ({
      id: `table ${tableId}`,
      text: names.get(tableId) ?? tableId,
      size: 0.42,
      placement,
      // Above the heads of guests in a row.
      lift: shape === "ROW" ? 1 : 0.5,
    })),
    ...layout.structures.map(({ structureId, type, label, placement }) => ({
      id: `structure ${structureId}`,
      text: SHORT_LABEL[type] ?? label,
      size: 0.6,
      placement,
      lift: 0.6,
    })),
    ...layout.services.map(({ serviceId, label, open, placement }) => ({
      id: `service ${serviceId}`,
      text: open ? label : `${label} (closed)`,
      size: 0.6,
      placement,
      lift: 0.6,
    })),
    ...(showZones ? layout.zones : []).map(({ zoneId, label, placement }) => ({
      id: `zone ${zoneId}`,
      text: label,
      size: 0.6,
      placement,
      lift: 2,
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
