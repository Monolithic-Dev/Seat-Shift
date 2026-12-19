"use client";

import { MotionConfig } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";

import { useTheme } from "@/features/theme/theme";
import { useMediaQuery } from "@/shared/use-media-query";

import { PlainWords, RequestKinds, SameRoom } from "./landing-sections";
import { RequestPanel } from "./request-panel";
import { layoutRoom, TEMPLATES, type RoomSettings } from "./room-layout";
import { RoomPlanner } from "./room-planner";
import { RoomSimulator } from "./room-simulator";
import { useSeatingDemo } from "./use-seating-demo";
import { Venue } from "./venue";

const FIRST_ROOM: RoomSettings = {
  template: "banquet",
  ...TEMPLATES.banquet.defaults,
};

export function Landing({ actions }: { actions: ReactNode }) {
  const theme = useTheme();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const demo = useSeatingDemo(reducedMotion ?? false);
  const [room, setRoom] = useState(FIRST_ROOM);
  const layout = useMemo(() => layoutRoom(room), [room]);

  return (
    <MotionConfig reducedMotion="user">
      <main>
        <section className="relative overflow-hidden lg:min-h-[max(42rem,calc(100svh-4.75rem))]">
          {/* Daylight or lamplight behind the room. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(60%_48%_at_68%_50%,var(--surface),transparent)] opacity-90 dark:bg-[radial-gradient(50%_49%_at_70%_50%,#1d4637,transparent)] dark:opacity-70"
          />
          <div className="relative mx-auto grid max-w-7xl px-5 lg:static lg:min-h-[inherit] lg:grid-cols-[minmax(0,28rem)_1fr]">
            <div className="pointer-events-none relative z-10 pt-10 lg:self-center lg:pt-0 lg:pb-16">
              <h1 className="animate-rise font-display text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
                Design the room, seat every guest
              </h1>
              <p className="mt-6 max-w-[34ch] animate-rise text-lg leading-relaxed text-muted [animation-delay:120ms]">
                Start from a room template or set your own sizes. Then arrange
                the seats, simulate the event and optimize the plan.
              </p>
              <div className="pointer-events-auto mt-8 w-fit animate-rise [animation-delay:240ms]">
                {actions}
                <a
                  href="#room"
                  className="mt-3 inline-flex min-h-11 items-center font-medium underline decoration-control underline-offset-4 hover:decoration-2"
                >
                  Try a room without an account
                </a>
              </div>
            </div>

            <div className="relative -mx-5 h-[min(112vw,30rem)] lg:absolute lg:inset-0 lg:mx-0 lg:h-auto">
              <Venue
                demo={demo}
                theme={theme}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="relative z-10 animate-rise pb-12 [animation-delay:360ms] lg:col-start-2 lg:w-full lg:max-w-2xl lg:justify-self-end lg:self-end lg:pb-8">
              <RequestPanel demo={demo} />
            </div>
          </div>
        </section>

        <RoomPlanner room={room} layout={layout} onChange={setRoom} />
        <RoomSimulator room={room} layout={layout} />
        <PlainWords />
        <SameRoom state={demo.state} />
        <RequestKinds />

        <section className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
          <h2 className="max-w-[16ch] font-display text-[clamp(2.25rem,5vw,4rem)] leading-none font-bold tracking-[-0.03em] text-balance">
            Set up the room for your next event
          </h2>
          <div className="mt-8">{actions}</div>
        </section>
      </main>
    </MotionConfig>
  );
}
