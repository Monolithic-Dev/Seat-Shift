"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  EdgesGeometry,
  MathUtils,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
  type Mesh,
} from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import type { PlacementDTO } from "@/lib/api/generated";

import { CATALOG, DRAG_TYPE } from "./catalog";
import {
  belongsInWall,
  editHall,
  editSeat,
  moveObject,
  placeObject,
  type NewObject,
  type Plan,
  type Selection,
} from "./plan";
import type { Palette } from "./scene-parts";
import { CHAIR_DEPTH, placeSeats } from "./table-seats";

/** How the scene changes the plan. */
export type SceneEditor = {
  edit: (change: (plan: Plan) => Plan, tag?: string) => void;
  /** Ends one drag, so the next one undoes by itself. */
  settle: () => void;
  add: (object: NewObject, spot: { x: number; z: number }) => void;
};

type FloorPoint = { x: number; z: number };

const FLOOR = new Plane(new Vector3(0, 1, 0), 0);

/** The spot on the floor under the pointer. `null` when it points at the sky. */
function toFloor(
  event: { clientX: number; clientY: number },
  camera: Camera,
  canvas: HTMLElement,
): FloorPoint | null {
  const box = canvas.getBoundingClientRect();
  const pointer = new Vector2(
    ((event.clientX - box.left) / box.width) * 2 - 1,
    1 - ((event.clientY - box.top) / box.height) * 2,
  );
  const ray = new Raycaster();
  ray.setFromCamera(pointer, camera);
  return ray.ray.intersectPlane(FLOOR, new Vector3());
}

/** Hands and tape measures are no finer than this, in metres. */
const GRID = 0.1;
const toGrid = (value: number) => Math.round(value / GRID) * GRID;
const TURN_STEP = 5;
/** A press that moves less than this, in pixels, is a click. */
const CLICK_SLOP = 4;

type Drag = {
  /** Called with the spot where the drag began and where it is now. */
  move: (from: FloorPoint, to: FloorPoint) => void;
  end: () => void;
};

/** Follows the pointer along the floor. The camera holds still meanwhile. */
export function useFloorDrag() {
  const get = useThree((three) => three.get);
  return useCallback(
    (event: ThreeEvent<PointerEvent>, { move, end }: Drag) => {
      const { camera, gl } = get();
      const controls = get().controls as OrbitControls | null;
      const { clientX, clientY, pointerId } = event.nativeEvent;
      const from = toFloor(event.nativeEvent, camera, gl.domElement);
      if (!from) return;
      let isDragging = false;
      if (controls) controls.enabled = false;

      const follow = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return;
        isDragging ||=
          Math.hypot(next.clientX - clientX, next.clientY - clientY) > CLICK_SLOP;
        const to = isDragging && toFloor(next, camera, gl.domElement);
        if (to) move(from, to);
      };
      const stop = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return;
        window.removeEventListener("pointermove", follow);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
        if (controls) controls.enabled = true;
        if (isDragging) end();
      };
      window.addEventListener("pointermove", follow);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
    },
    [get],
  );
}

let dragCount = 0;
export const newDragTag = () => `drag-${++dragCount}`;

/** What dragging an object or a chair does. */
export function dragSelection(
  plan: Pick<Plan, "layout" | "snapshot">,
  ref: Selection,
  editor: SceneEditor,
): Drag | null {
  const tag = newDragTag();
  const { layout, snapshot } = plan;
  if (ref.kind === "seat") {
    const seat = layout.seats.find((item) => item.seatId === ref.id);
    const tableId = snapshot.seats.find((item) => item.seatId === ref.id)?.tableId;
    const table = layout.tables.find((item) => item.tableId === tableId);
    if (!seat || !table) return null;
    const turn = MathUtils.degToRad(table.placement.rotationY);
    return {
      move: (from, to) => {
        const [dx, dz] = [to.x - from.x, to.z - from.z];
        const x = seat.x + dx * Math.cos(turn) - dz * Math.sin(turn);
        const z = seat.z + dx * Math.sin(turn) + dz * Math.cos(turn);
        editor.edit((next) => editSeat(next, ref.id, { x, z }), tag);
      },
      end: editor.settle,
    };
  }
  if (ref.kind === "guest" || ref.kind === "hall") return null;
  const start = placementIn(layout, ref);
  if (!start) return null;
  return {
    move: (from, to) => {
      const x = toGrid(start.x + to.x - from.x);
      const z = toGrid(start.z + to.z - from.z);
      editor.edit((next) => moveObject(next, ref, { x, z }), tag);
    },
    end: editor.settle,
  };
}

function placementIn(
  { tables, structures, services, zones }: Plan["layout"],
  { kind, id }: Selection,
): PlacementDTO | undefined {
  switch (kind) {
    case "table":
      return tables.find((item) => item.tableId === id)?.placement;
    case "structure":
      return structures.find((item) => item.structureId === id)?.placement;
    case "service":
      return services.find((item) => item.serviceId === id)?.placement;
    case "zone":
      return zones.find((item) => item.zoneId === id)?.placement;
    default:
      return undefined;
  }
}

type SelectionToolsProps = {
  layout: Plan["layout"];
  snapshot: Plan["snapshot"];
  selected: Selection | null;
  editor?: SceneEditor;
  palette: Palette;
};

/** An outline around the selected thing, with handles to resize and turn it. */
export function SelectionTools({ layout, snapshot, selected, editor, palette }: SelectionToolsProps) {
  if (!selected) return null;

  if (selected.kind === "hall") {
    const { width, depth } = layout.hall;
    const floor = { x: 0, y: 0, z: 0, rotationY: 0, width, depth, height: 0.05 };
    return (
      <>
        <Outline placement={floor} color={palette.tool} />
        {editor && <Handles selected={selected} placement={floor} margin={0.5} editor={editor} palette={palette} />}
      </>
    );
  }

  if (selected.kind === "seat" || selected.kind === "guest") {
    const seatId =
      selected.kind === "seat"
        ? selected.id
        : snapshot.assignments.find((item) => item.guestId === selected.id)?.seatId;
    const seat = placeSeats(layout, snapshot.seats).find((item) => item.seatId === seatId);
    if (!seat) return null;
    const size = { y: 0, width: 0.6, depth: 0.6, height: 1.4 };
    return <Outline placement={{ ...seat, ...size }} color={palette.tool} />;
  }

  const placement = placementIn(layout, selected);
  if (!placement) return null;
  const table = layout.tables.find((item) => item.tableId === selected.id);
  const structure = layout.structures.find((item) => item.structureId === selected.id);
  const isRow = selected.kind === "table" && table?.shape === "ROW";
  return (
    <>
      <Outline placement={{ ...placement, height: Math.max(0.05, placement.height) }} color={palette.tool} />
      {editor && (
        <Handles
          selected={selected}
          placement={placement}
          margin={selected.kind === "table" ? CHAIR_DEPTH + 0.3 : 0.4}
          // A row is as deep as its chairs.
          sides={isRow ? ["right", "left"] : undefined}
          canTurn={!(selected.kind === "structure" && structure && belongsInWall(structure.type))}
          editor={editor}
          palette={palette}
        />
      )}
    </>
  );
}

function Outline({ placement, color }: { placement: PlacementDTO; color: string }) {
  const { x, y, z, width, height, depth, rotationY } = placement;
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry()), []);
  useEffect(() => () => edges.dispose(), [edges]);
  return (
    <lineSegments
      geometry={edges}
      position={[x, y + height / 2 + 0.01, z]}
      rotation-y={MathUtils.degToRad(rotationY)}
      scale={[width + 0.06, height + 0.02, depth + 0.06]}
      renderOrder={9}
    >
      <lineBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
    </lineSegments>
  );
}

/** Which way each side lies, seen from the middle of an object that is not turned. */
const SIDES = {
  right: [1, 0],
  left: [-1, 0],
  front: [0, 1],
  back: [0, -1],
} as const;
type Side = keyof typeof SIDES;

/** Nothing can be dragged smaller than this. Settings allow less. */
const MIN_DRAG_SIZE = 0.3;

type HandlesProps = {
  selected: Selection;
  placement: PlacementDTO;
  /** Space between the object and its handles, in metres. */
  margin: number;
  sides?: Side[];
  canTurn?: boolean;
  editor: SceneEditor;
  palette: Palette;
};

function Handles({
  selected,
  placement,
  margin,
  sides = ["right", "left", "front", "back"],
  canTurn = false,
  editor,
  palette,
}: HandlesProps) {
  const startDrag = useFloorDrag();
  const { x, z, width, depth, rotationY } = placement;
  const angle = MathUtils.degToRad(rotationY);
  /** From the object's own directions to the hall's. */
  const toHall = (along: number, across: number): FloorPoint => ({
    x: along * Math.cos(angle) + across * Math.sin(angle),
    z: -along * Math.sin(angle) + across * Math.cos(angle),
  });

  function resize(side: Side, event: ThreeEvent<PointerEvent>) {
    const [along, across] = SIDES[side];
    const direction = toHall(along, across);
    const name = along ? "width" : "depth";
    const tag = newDragTag();
    startDrag(event, {
      move: (from, to) => {
        const pulled = (to.x - from.x) * direction.x + (to.z - from.z) * direction.z;
        if (selected.kind === "hall") {
          // The hall stays centred, so both walls move.
          const size = toGrid(placement[name] + pulled * 2);
          editor.edit((plan) => editHall(plan, { [name]: size }), tag);
        } else if (selected.kind !== "seat" && selected.kind !== "guest") {
          const size = Math.max(MIN_DRAG_SIZE, toGrid(placement[name] + pulled));
          // The opposite side stays where it is.
          const shift = (size - placement[name]) / 2;
          const spot = { x: x + direction.x * shift, z: z + direction.z * shift };
          editor.edit((plan) => placeObject(plan, selected, { ...spot, [name]: size }), tag);
        }
      },
      end: editor.settle,
    });
  }

  function turn(event: ThreeEvent<PointerEvent>) {
    if (selected.kind === "hall" || selected.kind === "seat" || selected.kind === "guest") return;
    const tag = newDragTag();
    startDrag(event, {
      move: (_from, to) => {
        const degrees = MathUtils.radToDeg(Math.atan2(to.x - x, to.z - z));
        const rotationY = Math.round(degrees / TURN_STEP) * TURN_STEP;
        editor.edit((plan) => placeObject(plan, selected, { rotationY }), tag);
      },
      end: editor.settle,
    });
  }

  const turnSpot = toHall(0, depth / 2 + margin + 0.9);
  return (
    <>
      {sides.map((side) => {
        const [along, across] = SIDES[side];
        const spot = toHall(along * (width / 2 + margin), across * (depth / 2 + margin));
        return (
          <Handle
            key={side}
            x={x + spot.x}
            z={z + spot.z}
            color={palette.tool}
            onPress={(event) => resize(side, event)}
          />
        );
      })}
      {canTurn && (
        <Handle
          x={x + turnSpot.x}
          z={z + turnSpot.z}
          color={palette.service}
          isRing
          onPress={turn}
        />
      )}
    </>
  );
}

type HandleProps = {
  x: number;
  z: number;
  color: string;
  isRing?: boolean;
  onPress: (event: ThreeEvent<PointerEvent>) => void;
};

/** A dot that keeps its size on screen however far away the camera is. */
function Handle({ x, z, color, isRing, onPress }: HandleProps) {
  const mesh = useRef<Mesh>(null);
  useFrame(({ camera }) => {
    mesh.current?.scale.setScalar(camera.position.distanceTo(mesh.current.position) * 0.011);
  });
  return (
    <mesh
      ref={mesh}
      position={[x, 0.12, z]}
      rotation-x={isRing ? -Math.PI / 2 : 0}
      renderOrder={10}
      onPointerDown={(event) => {
        event.stopPropagation();
        onPress(event);
      }}
      onClick={(event) => event.stopPropagation()}
    >
      {isRing ? <torusGeometry args={[0.9, 0.42, 12, 28]} /> : <sphereGeometry args={[1, 20, 16]} />}
      <meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
    </mesh>
  );
}

/** Lets things from the list of components be dropped onto the floor. */
export function DropTarget({ editor }: { editor: SceneEditor }) {
  const camera = useThree((three) => three.camera);
  const canvas = useThree((three) => three.gl.domElement);

  useEffect(() => {
    const allow = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes(DRAG_TYPE)) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      const name = event.dataTransfer?.getData(DRAG_TYPE);
      const item = CATALOG.flatMap(({ items }) => items).find((entry) => entry.name === name);
      const spot = item && toFloor(event, camera, canvas);
      if (!item || !spot) return;
      event.preventDefault();
      editor.add(item.object, { x: toGrid(spot.x), z: toGrid(spot.z) });
    };
    canvas.addEventListener("dragover", allow);
    canvas.addEventListener("drop", drop);
    return () => {
      canvas.removeEventListener("dragover", allow);
      canvas.removeEventListener("drop", drop);
    };
  }, [camera, canvas, editor]);

  return null;
}
