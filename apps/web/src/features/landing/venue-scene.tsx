"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  type BufferGeometry,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type InstancedMesh,
  MathUtils,
  Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  NeutralToneMapping,
  type PointLight,
  type PointsMaterial,
  QuadraticBezierCurve3,
  type Sprite,
  TubeGeometry,
  Vector3,
} from "three";

import type { Theme } from "@/features/theme/theme";

import { GUESTS, seatPosition, TABLE_CENTERS } from "./seating";
import type { SeatingDemoState } from "./use-seating-demo";
import {
  BULBS,
  fadePaint,
  GUEST_COLORS,
  GUEST_HEIGHT,
  PAINT,
  POLE_HEIGHT,
  POLES,
  SEAT_HEIGHT,
  SHAPES,
  TABLE_HEIGHT,
  TOGETHER_COLOR,
  WIRE_SHAPE,
} from "./venue-models";

const TRAVEL_SECONDS = 1.35;
const CAMERA_DISTANCE = 19.5;
/** Wide screens keep the left of the hero free for its text. */
const WIDE_SCREEN = 1024;

type VenueSceneProps = {
  state: SeatingDemoState;
  theme: Theme;
  /** Stops rendering while the room is off screen. */
  active: boolean;
  onPick: (guest: string) => void;
};

type Positions = Map<string, Vector3>;

export default function VenueScene({
  state,
  theme,
  active,
  onPick,
}: VenueSceneProps) {
  const turn = useRef(0);
  const drag = useRef<{ x: number; turn: number } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const labels = useRef<Map<string, HTMLSpanElement>>(new Map());
  const positions = useRef<Positions>(new Map());

  const named = new Set([...state.selected, ...(hovered ? [hovered] : [])]);

  return (
    <div
      className={`absolute inset-0 animate-fade touch-pan-y ${hovered ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
      onPointerDown={(event) => {
        drag.current = { x: event.clientX, turn: turn.current };
      }}
      onPointerMove={(event) => {
        if (!drag.current || event.buttons === 0) return;
        turn.current =
          drag.current.turn + (event.clientX - drag.current.x) * 0.006;
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      // The controls and the floor plan below say the same in text.
      aria-hidden="true"
    >
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 30, near: 1, far: 60, position: [0, 10, 17] }}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.toneMapping = NeutralToneMapping;
        }}
      >
        <CameraRig turn={turn} />
        <Atmosphere theme={theme} />
        <Room theme={theme} />
        {state.plan.map((guest, seat) =>
          guest === null ? null : (
            <GuestFigure
              key={guest}
              guest={guest}
              seat={seat}
              selected={state.selected.includes(guest)}
              hovered={hovered === guest}
              positions={positions}
              onPick={onPick}
              onHover={setHovered}
            />
          ),
        )}
        {(state.phase === "linking" || state.phase === "moving") && (
          <RequestLine
            key={state.selected.join()}
            from={state.selected[0]}
            to={state.selected[1]}
            leaving={state.phase === "moving"}
            positions={positions}
          />
        )}
        <LabelTracker positions={positions} labels={labels} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[...named].map((guest) => (
          <span
            key={guest}
            ref={(element) => {
              const current = labels.current;
              if (element) current.set(guest, element);
              return () => {
                current.delete(guest);
              };
            }}
            className={`absolute top-0 left-0 rounded-full px-2.5 py-1 text-xs font-semibold opacity-0 shadow-sm ${
              state.selected.includes(guest)
                ? "bg-together text-page"
                : "bg-surface text-ink"
            }`}
          >
            {guest}
          </span>
        ))}
      </div>
    </div>
  );
}

/** How far to move toward a target this frame, whatever the frame rate. */
function easing(speed: number, delta: number): number {
  return 1 - Math.exp(-speed * Math.min(delta, 0.1));
}

function CameraRig({ turn }: { turn: RefObject<number> }) {
  const view = useRef({ yaw: -0.5, pitch: 0.75 });

  useFrame(({ camera, pointer, size }, delta) => {
    const wide = size.width >= WIDE_SCREEN;
    const amount = easing(3, delta);
    const { current } = view;
    current.yaw += (turn.current * -1 + pointer.x * 0.12 + 0.28 - current.yaw) * amount;
    current.pitch += (0.56 - pointer.y * 0.05 - current.pitch) * amount;

    // Narrow canvases need more distance to fit the platform's width.
    const aspect = size.width / size.height;
    const distance = CAMERA_DISTANCE * (wide ? 1.42 : Math.max(1.12, 1.75 / aspect));
    const flat = Math.cos(current.pitch) * distance;
    camera.position.set(
      Math.sin(current.yaw) * flat,
      Math.sin(current.pitch) * distance,
      Math.cos(current.yaw) * flat,
    );
    camera.lookAt(0, 0.7, 0);

    if ("setViewOffset" in camera) {
      const { width, height } = size;
      const shift = wide ? width * 0.2 : 0;
      const lift = wide ? height * 0.045 : 0;
      camera.setViewOffset(width, height, -shift, lift, width, height);
    }
  });

  return null;
}

const LIGHTING = {
  light: {
    sun: new Color("#fff3df"),
    sunPower: 2.7,
    sky: new Color("#f2fbff"),
    ground: new Color("#c3d6ce"),
    skyPower: 1.5,
    candle: 0,
    glow: 0,
  },
  dark: {
    sun: new Color("#9fc4e8"),
    sunPower: 1.35,
    sky: new Color("#8fb8b4"),
    ground: new Color("#2c4438"),
    skyPower: 1.5,
    candle: 7,
    glow: 0.55,
  },
};

/** Daylight or evening, fading between the two when the theme changes. */
function Atmosphere({ theme }: { theme: Theme }) {
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const firstFrame = useRef(true);

  useFrame((_, delta) => {
    const target = LIGHTING[theme];
    const amount = firstFrame.current ? 1 : easing(3.5, delta);
    firstFrame.current = false;
    fadePaint(theme, amount);
    if (sun.current) {
      sun.current.color.lerp(target.sun, amount);
      sun.current.intensity +=
        (target.sunPower - sun.current.intensity) * amount;
    }
    if (sky.current) {
      sky.current.color.lerp(target.sky, amount);
      sky.current.groundColor.lerp(target.ground, amount);
      sky.current.intensity +=
        (target.skyPower - sky.current.intensity) * amount;
    }
  });

  return (
    <>
      <hemisphereLight ref={sky} />
      <directionalLight
        ref={sun}
        position={[-6, 11, 5]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-8.5, 8.5, 8.5, -8.5, 1, 26]}
        />
      </directionalLight>
    </>
  );
}

let glowTexture: CanvasTexture | undefined;

function getGlowTexture(): CanvasTexture {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255, 205, 140, 1)");
    gradient.addColorStop(0.25, "rgba(255, 180, 100, 0.45)");
    gradient.addColorStop(1, "rgba(255, 160, 80, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  glowTexture = new CanvasTexture(canvas);
  return glowTexture;
}

const BULB_POINTS = new Float32Array(BULBS.flatMap((bulb) => bulb.toArray()));

function Room({ theme }: { theme: Theme }) {
  const bulbs = useRef<InstancedMesh>(null);
  const halos = useRef<PointsMaterial>(null);
  const [halo] = useState(getGlowTexture);

  useEffect(() => {
    const mesh = bulbs.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    BULBS.forEach((bulb, i) => mesh.setMatrixAt(i, matrix.setPosition(bulb)));
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!halos.current) return;
    halos.current.opacity +=
      (LIGHTING[theme].glow - halos.current.opacity) * easing(2, delta);
  });

  return (
    <group dispose={null}>
      <mesh
        geometry={SHAPES.platform}
        material={PAINT.floor.material}
        position-y={-0.08}
        receiveShadow
      />
      <mesh
        geometry={SHAPES.platformBase}
        material={PAINT.rim.material}
        position-y={-0.26}
      />
      <mesh geometry={SHAPES.inlay} material={PAINT.brass.material} />
      {TABLE_CENTERS.map(([x, z], table) => (
        <Table key={table} x={x} z={z} theme={theme} halo={halo} />
      ))}
      {POLES.map((pole, i) => (
        <group key={i} position={pole}>
          <mesh
            geometry={SHAPES.pole}
            material={PAINT.brass.material}
            position-y={POLE_HEIGHT / 2}
            castShadow
          />
          <mesh
            geometry={SHAPES.poleFoot}
            material={PAINT.rim.material}
            position-y={0.04}
          />
        </group>
      ))}
      <mesh geometry={WIRE_SHAPE} material={PAINT.wire.material} />
      <instancedMesh
        ref={bulbs}
        args={[SHAPES.bulb, PAINT.bulb.material, BULBS.length]}
        frustumCulled={false}
      />
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[BULB_POINTS, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={halos}
          map={halo}
          size={0.95}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}

const CHAIRS = [0, 1, 2, 3, 4, 5].map((seat) => {
  const { angle, x, z } = seatPosition(seat);
  const [tableX, tableZ] = TABLE_CENTERS[0];
  return { angle, x: x - tableX, z: z - tableZ };
});

type TableProps = { x: number; z: number; theme: Theme; halo: CanvasTexture };

function Table({ x, z, theme, halo }: TableProps) {
  const light = useRef<PointLight>(null);
  const flame = useRef<Group>(null);
  const glow = useRef<Sprite>(null);
  const level = useRef(0);

  useFrame(({ clock }, delta) => {
    const target = LIGHTING[theme];
    // Tables light up one after another.
    const speed = 1.6 + Math.abs(x + z * 0.4) * 0.35;
    level.current +=
      ((target.candle ? 1 : 0) - level.current) * easing(speed, delta);
    const time = clock.elapsedTime * 7 + x * 3 + z;
    const flicker = 1 + Math.sin(time) * 0.05 + Math.sin(time * 2.3) * 0.04;
    if (light.current) {
      light.current.intensity = LIGHTING.dark.candle * level.current * flicker;
    }
    flame.current?.scale.setScalar(Math.max(0.001, level.current * flicker));
    if (glow.current) glow.current.material.opacity = level.current * 0.8;
  });

  return (
    <group position={[x, 0, z]}>
      <mesh
        geometry={SHAPES.cloth}
        material={PAINT.cloth.material}
        castShadow
        receiveShadow
      />
      <group position-y={TABLE_HEIGHT}>
        <mesh
          geometry={SHAPES.leaves}
          material={PAINT.leaf.material}
          castShadow
        />
        <mesh
          geometry={SHAPES.candle}
          material={PAINT.wax.material}
          position-y={0.13}
          castShadow
        />
        <group ref={flame} position-y={0.33}>
          <mesh geometry={SHAPES.flame}>
            <meshBasicMaterial color="#ffd890" toneMapped={false} />
          </mesh>
        </group>
        <sprite ref={glow} position-y={0.34} scale={1.5}>
          <spriteMaterial
            map={halo}
            transparent
            opacity={0}
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </sprite>
        <pointLight
          ref={light}
          position-y={0.75}
          color="#ffb469"
          distance={5}
          decay={1.7}
          intensity={0}
        />
      </group>
      {CHAIRS.map((chair) => (
        <mesh
          key={chair.angle}
          geometry={SHAPES.chair}
          material={PAINT.chair.material}
          position={[chair.x, 0, chair.z]}
          rotation-y={chair.angle}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}

type GuestFigureProps = {
  guest: string;
  seat: number;
  selected: boolean;
  hovered: boolean;
  positions: RefObject<Positions>;
  onPick: (guest: string) => void;
  onHover: (guest: string | null) => void;
};

type Journey = { seat: number; from: Vector3; to: Vector3; start: number };

function seatPoint(seat: number): Vector3 {
  const { x, z } = seatPosition(seat);
  return new Vector3(x, SEAT_HEIGHT, z);
}

function GuestFigure({
  guest,
  seat,
  selected,
  hovered,
  positions,
  onPick,
  onHover,
}: GuestFigureProps) {
  const figure = useRef<Group>(null);
  const body = useRef<MeshStandardMaterial>(null);
  const marker = useRef<Mesh>(null);
  const journey = useRef<Journey | null>(null);
  const arrival = useRef<number | null>(null);
  const index = GUESTS.indexOf(guest);
  const color = GUEST_COLORS[index % GUEST_COLORS.length];

  useFrame(({ clock }, delta) => {
    const group = figure.current;
    if (!group) return;
    const now = clock.elapsedTime;

    if (!journey.current) {
      const point = seatPoint(seat);
      journey.current = { seat, from: point, to: point, start: -TRAVEL_SECONDS };
      arrival.current = now + 0.25 + index * 0.035;
      positions.current.set(guest, group.position);
    } else if (journey.current.seat !== seat) {
      journey.current = {
        seat,
        from: group.position.clone(),
        to: seatPoint(seat),
        // The two guests who asked go first.
        start: now + (selected ? 0 : 0.3),
      };
    }

    const { from, to, start } = journey.current;
    const progress = MathUtils.clamp((now - start) / TRAVEL_SECONDS, 0, 1);
    group.position.lerpVectors(
      from,
      to,
      MathUtils.smootherstep(progress, 0, 1),
    );
    group.position.y += Math.sin(progress * Math.PI) * 1.7;

    // Guests pop into their seats as the room opens, then settle on landing.
    const opening = MathUtils.clamp((now - (arrival.current ?? now)) / 0.5, 0, 1);
    const pop = 1 + 2.4 * (opening - 1) ** 3 + 1.4 * (opening - 1) ** 2;
    const sinceLanding = now - start - TRAVEL_SECONDS;
    const squash =
      sinceLanding > 0 && sinceLanding < 0.35
        ? Math.sin((sinceLanding / 0.35) * Math.PI) * 0.14
        : 0;
    const size = Math.max(0.001, pop) * (hovered ? 1.1 : 1);
    group.scale.set(size * (1 + squash), size * (1 - squash), size * (1 + squash));

    const amount = easing(7, delta);
    body.current?.color.lerp(selected ? TOGETHER_COLOR : color, amount);
    if (marker.current) {
      const markerSize =
        marker.current.scale.x +
        ((selected ? 1 : 0.001) - marker.current.scale.x) * amount;
      marker.current.scale.setScalar(markerSize);
      marker.current.position.set(
        group.position.x,
        0.03,
        group.position.z,
      );
    }
  });

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    // A drag that ends on a guest turns the room; it does not pick them.
    if (event.delta < 6) onPick(guest);
  }

  return (
    <>
      <group
        ref={figure}
        scale={0.001}
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(guest);
        }}
        onPointerOut={() => onHover(null)}
      >
        <mesh geometry={SHAPES.body} castShadow dispose={null}>
          <meshStandardMaterial ref={body} color={color} roughness={0.5} />
        </mesh>
        <mesh
          geometry={SHAPES.head}
          material={PAINT.head.material}
          castShadow
          dispose={null}
        />
      </group>
      <mesh ref={marker} geometry={SHAPES.marker} scale={0.001} dispose={null}>
        <meshBasicMaterial color={TOGETHER_COLOR} toneMapped={false} />
      </mesh>
    </>
  );
}

type RequestLineProps = {
  from: string;
  to: string;
  leaving: boolean;
  positions: RefObject<Positions>;
};

/** A line that draws itself from one guest to the other. */
function RequestLine({ from, to, leaving, positions }: RequestLineProps) {
  const mesh = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const start = useRef<number | null>(null);

  useFrame(({ clock }, delta) => {
    const line = mesh.current;
    if (!line) return;
    if (start.current === null) {
      const a = positions.current.get(from);
      const b = positions.current.get(to);
      if (!a || !b) return;
      const top = new Vector3(0, GUEST_HEIGHT + 0.1, 0);
      const ends = [a.clone().add(top), b.clone().add(top)] as const;
      const middle = new Vector3().lerpVectors(ends[0], ends[1], 0.5);
      middle.y += 1.2 + ends[0].distanceTo(ends[1]) * 0.28;
      line.geometry.dispose();
      line.geometry = new TubeGeometry(
        new QuadraticBezierCurve3(ends[0], middle, ends[1]),
        64,
        0.035,
        8,
      );
      start.current = clock.elapsedTime;
      line.visible = true;
    }
    const drawn = MathUtils.smoothstep(clock.elapsedTime - start.current, 0, 0.9);
    const count = line.geometry.index?.count ?? 0;
    // Each ring of the tube uses 48 indices.
    line.geometry.setDrawRange(0, Math.floor((count / 48) * drawn) * 48);
    line.material.opacity +=
      ((leaving ? 0 : 1) - line.material.opacity) * easing(9, delta);
  });

  return (
    <mesh ref={mesh} visible={false}>
      <meshBasicMaterial color={TOGETHER_COLOR} transparent toneMapped={false} />
    </mesh>
  );
}

const projected = new Vector3();

function placeLabel(label: HTMLElement, x: number, y: number): void {
  label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  label.style.opacity = "1";
}

/** Keeps the HTML name tags above their guests. */
function LabelTracker({
  positions,
  labels,
}: {
  positions: RefObject<Positions>;
  labels: RefObject<Map<string, HTMLSpanElement>>;
}) {
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);

  useFrame(() => {
    for (const [guest, label] of labels.current) {
      const position = positions.current.get(guest);
      if (!position) continue;
      projected.copy(position);
      projected.y += GUEST_HEIGHT + 0.2;
      projected.project(camera);
      const x = ((projected.x + 1) / 2) * size.width;
      const y = ((1 - projected.y) / 2) * size.height;
      placeLabel(label, x, y);
    }
  });

  return null;
}
