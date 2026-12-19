"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

import type { Theme } from "@/features/theme/theme";

import { FloorPlan } from "./floor-plan";
import type { SeatingDemo } from "./use-seating-demo";

const VenueScene = dynamic(() => import("./venue-scene"), { ssr: false });

let webGlSupport: boolean | undefined;

function supportsWebGl(): boolean {
  webGlSupport ??= Boolean(document.createElement("canvas").getContext("webgl2"));
  return webGlSupport;
}

type VenueProps = {
  demo: SeatingDemo;
  /** Both are null until the browser has hydrated. */
  theme: Theme | null;
  reducedMotion: boolean | null;
};

/** The 3D room, or the floor plan for reduced motion and missing WebGL. */
export function Venue({ demo, theme, reducedMotion }: VenueProps) {
  const { state, dispatch } = demo;
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!container.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const ready = theme !== null && reducedMotion !== null;
  const show3d = ready && !reducedMotion && supportsWebGl();
  const plan = (
    <div className="absolute inset-0 grid place-items-center p-4 lg:left-1/2 lg:p-16">
      <div className="w-full max-w-xl">
        <FloorPlan state={state} />
      </div>
    </div>
  );

  useEffect(() => {
    if (show3d) dispatch({ type: "start" });
  }, [show3d, dispatch]);

  return (
    <div ref={container} className="absolute inset-0">
      {show3d ? (
        <SceneBoundary fallback={plan}>
          <VenueScene
            state={state}
            theme={theme}
            active={visible}
            onPick={(guest) => dispatch({ type: "pick", guest })}
          />
        </SceneBoundary>
      ) : (
        ready && plan
      )}
    </div>
  );
}

/** A graphics failure must not take the page down with it. */
class SceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
