"use client";

import { motion } from "motion/react";

import { FloorPlan } from "./floor-plan";
import { Key } from "./key";
import { SECTION_HEADING } from "./section-styles";
import type { SeatingDemoState } from "./use-seating-demo";

const IN_VIEW = { once: true, amount: 0.5 } as const;

const RULES = [
  {
    rule: "Same table",
    guests: "Meera and Jonah",
    mark: "bg-together",
    tilt: -1.5,
  },
  {
    rule: "Different tables",
    guests: "Theo and Luis",
    mark: "bg-[#4f7ea6] dark:bg-[#8ab8de]",
    tilt: 1,
  },
  {
    rule: "Keep this seat",
    guests: "Ines, table 3",
    mark: "bg-glow",
    tilt: -0.6,
  },
];

/** A request in a sentence, and the rules drafted from it. */
export function PlainWords() {
  return (
    <section className="border-y border-line bg-surface transition-colors duration-600">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <h2 className="max-w-prose text-lg text-muted">
          Then add your guests and what they asked for. AI drafts the seating
          rules, and you check them before anyone is placed.
        </h2>
        <motion.p
          initial="hidden"
          whileInView="shown"
          viewport={IN_VIEW}
          className="mt-6 max-w-[26ch] font-display text-[clamp(2rem,5vw,4rem)] leading-[1.14] font-semibold tracking-[-0.03em]"
        >
          “<Marked step={0}>Meera and Jonah want to sit together.</Marked>{" "}
          <Marked step={1}>Keep Theo away from Luis,</Marked> and{" "}
          <Marked step={2}>leave Ines where she is.</Marked>”
        </motion.p>
        <motion.ul
          initial="hidden"
          whileInView="shown"
          viewport={IN_VIEW}
          className="mt-12 flex flex-wrap gap-4"
        >
          {RULES.map(({ rule, guests, mark, tilt }, step) => (
            <motion.li
              key={rule}
              variants={{
                hidden: { opacity: 0, y: -36, rotate: 0 },
                shown: { opacity: 1, y: 0, rotate: tilt },
              }}
              transition={{
                type: "spring",
                stiffness: 190,
                damping: 17,
                delay: 0.5 + step * 0.35,
              }}
              className="min-w-56 rounded-xl border border-line bg-page px-5 py-4"
            >
              <span className={`mb-3 block h-1.5 w-10 rounded-full ${mark}`} />
              <span className="block text-sm text-muted">{rule}</span>
              <span className="block font-display text-xl font-semibold">
                {guests}
              </span>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

function Marked({ step, children }: { step: number; children: string }) {
  return (
    <span className="relative">
      <motion.span
        variants={{
          hidden: { backgroundSize: "0% 0.14em" },
          shown: { backgroundSize: "100% 0.14em" },
        }}
        transition={{ duration: 0.6, delay: 0.2 + step * 0.35 }}
        className={`bg-no-repeat [background-position:0_94%] ${
          [
            "bg-[linear-gradient(var(--together),var(--together))]",
            "bg-[linear-gradient(#4f7ea6,#4f7ea6)] dark:bg-[linear-gradient(#8ab8de,#8ab8de)]",
            "bg-[linear-gradient(var(--glow),var(--glow))]",
          ][step]
        }`}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** The hero's room from above: what optimizing did to the seating plan. */
export function SameRoom({ state }: { state: SeatingDemoState }) {
  return (
    <section
      id="optimize"
      className="mx-auto grid max-w-7xl scroll-mt-4 items-center gap-12 px-5 py-20 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-20"
    >
      <div>
        <h2 className={SECTION_HEADING}>
          Optimize who sits where, and move as few as possible
        </h2>
        <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-muted">
          See the result in 3D or from above. This plan follows the room at the
          top of the page, so seat two guests together there to see who moves.
        </p>
        <ul className="mt-8 space-y-3 text-sm font-medium">
          <Key className="bg-together">Asked to sit together</Key>
          <Key className="bg-glow">Moved to make room</Key>
          <Key className="bg-ink/75">Kept their seat</Key>
          <Key className="border-2 border-dashed border-control">Empty seat</Key>
        </ul>
      </div>
      <div className="mx-auto w-full max-w-2xl">
        <FloorPlan state={state} />
      </div>
    </section>
  );
}

const KINDS = [
  {
    name: "Together",
    detail: "Friends, partners and families share a table.",
    seats: [20, 46],
    tint: [true, true],
  },
  {
    name: "Apart",
    detail: "Two guests who should not meet get different tables.",
    seats: [12, 88],
    tint: [true, true],
  },
  {
    name: "Stay put",
    detail: "Anyone you lock keeps their exact seat.",
    seats: [50],
    tint: [true],
  },
  {
    name: "If possible",
    detail: "Softer wishes count, but never block a plan that works.",
    seats: [20, 46],
    tint: [true, false],
  },
];

/** What a planner can ask for. Each row has a small drawing of the rule. */
export function RequestKinds() {
  return (
    <section className="mx-auto max-w-7xl px-5">
      <h2 className={`${SECTION_HEADING} max-w-[18ch]`}>
        The rules your seating plan follows
      </h2>
      <dl className="mt-10 border-t border-line">
        {KINDS.map(({ name, detail, seats, tint }) => (
          <motion.div
            key={name}
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.8 }}
            className="grid items-center gap-x-8 gap-y-1 border-b border-line py-6 sm:grid-cols-[14rem_1fr_8rem]"
          >
            <dt className="font-display text-2xl font-semibold tracking-tight">
              {name}
            </dt>
            <dd className="text-muted">{detail}</dd>
            <dd aria-hidden="true" className="max-sm:mt-3">
              <svg viewBox="0 0 100 28" className="h-9 w-32 overflow-visible">
                <path
                  d="M0 24H100"
                  className="stroke-line"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {name === "Stay put" && (
                  <circle
                    cx="50"
                    cy="13"
                    r="13"
                    className="fill-none stroke-control"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}
                {seats.map((x, i) => (
                  <motion.circle
                    key={x}
                    cy="13"
                    r="8"
                    strokeWidth="2"
                    variants={{ hidden: { cx: 50 }, shown: { cx: x } }}
                    transition={{ type: "spring", stiffness: 90, damping: 13 }}
                    className={
                      tint[i]
                        ? "fill-together stroke-together"
                        : "fill-page stroke-together"
                    }
                  />
                ))}
              </svg>
            </dd>
          </motion.div>
        ))}
      </dl>
    </section>
  );
}
