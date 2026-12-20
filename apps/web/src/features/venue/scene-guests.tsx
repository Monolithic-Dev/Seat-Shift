"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Color, type InstancedMesh } from "three";

import { SHAPES } from "@/features/landing/venue-models";

import { pressHandlers, toMatrix, type Palette, type Place, type Press } from "./scene-parts";

const WALK_MS = 1100;
/** How high a guest hops on the way, in metres. Keeps them clear of the tables. */
const HOP = 1.2;

export type SeatedGuest = { guestId: string; seatId: string; place: Place };

type Walk = { seatId: string; from: Place; to: Place; startedAt: number };

type GuestsProps = {
  guests: SeatedGuest[];
  palette: Palette;
  /** Guests to point out, by guest ID. */
  marks?: Map<string, string>;
  /** Where new guests come in. */
  door: { x: number; z: number };
  onPress?: Press;
};

/** Guests in their seats. One who gets another seat walks over to it. */
export function Guests({ guests, palette, marks, door, onPress }: GuestsProps) {
  const body = useRef<InstancedMesh>(null);
  const head = useRef<InstancedMesh>(null);
  const walks = useRef<Map<string, Walk> | null>(null);
  const invalidate = useThree((three) => three.invalidate);

  useLayoutEffect(() => {
    const now = performance.now();
    const previous = walks.current;
    const stands = !previous || matchMedia("(prefers-reduced-motion: reduce)").matches;
    walks.current = new Map(
      guests.map(({ guestId, seatId, place }) => {
        const last = previous?.get(guestId);
        // Someone whose table is being moved stays on their chair.
        if (stands || last?.seatId === seatId) {
          const walk = last?.seatId === seatId ? { ...last, to: place } : null;
          return [guestId, walk ?? { seatId, from: place, to: place, startedAt: 0 }];
        }
        const from = last ? placeAt(last, now) : { ...place, ...door, y: 0 };
        return [guestId, { seatId, from, to: place, startedAt: now }];
      }),
    );
    guests.forEach(({ guestId }, i) => {
      body.current?.setColorAt(i, new Color(marks?.get(guestId) ?? palette.guest));
      head.current?.setColorAt(i, new Color(palette.head));
    });
    for (const mesh of [body.current, head.current]) {
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    invalidate();
  });

  useFrame(() => {
    if (!body.current || !head.current || !walks.current) return;
    const now = performance.now();
    let isWalking = false;
    [...walks.current.values()].forEach((walk, i) => {
      const matrix = toMatrix(placeAt(walk, now));
      body.current?.setMatrixAt(i, matrix);
      head.current?.setMatrixAt(i, matrix);
      isWalking ||= now < walk.startedAt + WALK_MS;
    });
    for (const mesh of [body.current, head.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      // Pressing a guest needs to know how far they reach.
      if (!isWalking) mesh.computeBoundingSphere();
    }
    if (isWalking) invalidate();
  });

  if (guests.length === 0) return null;
  return (["body", "head"] as const).map((part) => (
    <instancedMesh
      key={`${part}-${guests.length}`}
      ref={part === "body" ? body : head}
      args={[SHAPES[part], undefined, guests.length]}
      castShadow
      dispose={null}
      frustumCulled={false}
      {...pressHandlers(onPress)}
    >
      <meshStandardMaterial roughness={0.75} />
    </instancedMesh>
  ));
}

function placeAt({ from, to, startedAt }: Walk, now: number): Place {
  const progress = Math.min(1, Math.max(0, (now - startedAt) / WALK_MS));
  if (progress === 1) return to;
  const eased = progress * progress * (3 - 2 * progress);
  const between = (a: number, b: number) => a + (b - a) * eased;
  return {
    x: between(from.x, to.x),
    y: between(from.y, to.y) + Math.sin(progress * Math.PI) * HOP,
    z: between(from.z, to.z),
    rotationY: between(from.rotationY, to.rotationY),
  };
}
