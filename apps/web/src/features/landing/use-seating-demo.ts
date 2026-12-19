"use client";

import { useEffect, useReducer } from "react";

import {
  areNeighbours,
  INITIAL_PLAN,
  seatTogether,
  type Arrangement,
  type Pair,
  type Plan,
} from "./seating";

const LINK_MS = 1_300;
const MOVE_MS = 1_900;
const BETWEEN_REQUESTS_MS = 3_200;
const FIRST_REQUEST_MS = 2_200;

/** Plays once by itself, until it runs out or the visitor takes over. */
const SCRIPT: readonly Pair[] = [
  ["Meera", "Jonah"],
  ["Hana", "Zara"],
  ["Freya", "Dev"],
];

/**
 * idle: waiting for a request. linking: a line joins the two guests.
 * moving: guests walk to their seats. settled: the result is shown.
 */
type Phase = "idle" | "linking" | "moving" | "settled";

export type SeatingDemoState = {
  plan: Plan;
  selected: Pair;
  /** The guest that the next click in the room replaces. */
  nextPick: 0 | 1;
  kept: readonly Pair[];
  result: Arrangement | null;
  phase: Phase;
  /** How far the script is, and whether it is running. */
  step: number;
  playing: boolean;
};

type Action =
  | { type: "start" }
  | { type: "toggle-playing" }
  | { type: "play-next" }
  | { type: "choose"; slot: 0 | 1; guest: string }
  | { type: "pick"; guest: string }
  | { type: "request" }
  | { type: "move" }
  | { type: "settle" }
  | { type: "reset" };

const INITIAL_STATE: SeatingDemoState = {
  plan: INITIAL_PLAN,
  selected: SCRIPT[0],
  nextPick: 0,
  kept: [],
  result: null,
  phase: "idle",
  step: 0,
  playing: false,
};

export function isBusy({ phase }: SeatingDemoState): boolean {
  return phase === "linking" || phase === "moving";
}

function samePair([a, b]: Pair, [c, d]: Pair): boolean {
  return (a === c && b === d) || (a === d && b === c);
}

function choose(
  state: SeatingDemoState,
  slot: 0 | 1,
  guest: string,
): SeatingDemoState {
  const [a, b] = state.selected;
  let selected: Pair = slot === 0 ? [guest, b] : [a, guest];
  // Choosing the other guest again swaps the two, so they always differ.
  if (selected[0] === selected[1]) selected = [b, a];
  return {
    ...state,
    selected,
    nextPick: slot === 0 ? 1 : 0,
    result: null,
    phase: "idle",
    playing: false,
  };
}

function reducer(state: SeatingDemoState, action: Action): SeatingDemoState {
  switch (action.type) {
    case "start":
      return { ...state, playing: true };
    case "toggle-playing":
      return { ...state, playing: !state.playing };
    case "play-next":
      return {
        ...state,
        selected: SCRIPT[state.step],
        step: state.step + 1,
        result: null,
        phase: "linking",
      };
    case "choose":
      return isBusy(state) ? state : choose(state, action.slot, action.guest);
    case "pick":
      return isBusy(state)
        ? state
        : choose(state, state.nextPick, action.guest);
    case "request":
      return isBusy(state)
        ? state
        : { ...state, playing: false, result: null, phase: "linking" };
    case "move": {
      const { selected, plan } = state;
      const earlier = state.kept.filter((pair) => !samePair(pair, selected));
      const result = seatTogether(plan, selected, earlier);
      return {
        ...state,
        plan: result.plan,
        kept: [
          ...earlier.filter((pair) => areNeighbours(result.plan, pair)),
          selected,
        ],
        result,
        phase: "moving",
      };
    }
    case "settle":
      return {
        ...state,
        phase: "settled",
        playing: state.playing && state.step < SCRIPT.length,
      };
    case "reset":
      return INITIAL_STATE;
  }
}

export function useSeatingDemo(reducedMotion: boolean) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const { phase, playing, step } = state;

  useEffect(() => {
    const next = nextAction();
    if (!next) return;
    const timer = setTimeout(() => dispatch(next.action), next.after);
    return () => clearTimeout(timer);

    function nextAction(): { action: Action; after: number } | null {
      if (phase === "linking") {
        return { action: { type: "move" }, after: reducedMotion ? 0 : LINK_MS };
      }
      if (phase === "moving") {
        return {
          action: { type: "settle" },
          after: reducedMotion ? 0 : MOVE_MS,
        };
      }
      if (playing && step < SCRIPT.length) {
        return {
          action: { type: "play-next" },
          after: step === 0 ? FIRST_REQUEST_MS : BETWEEN_REQUESTS_MS,
        };
      }
      return null;
    }
  }, [phase, playing, step, reducedMotion]);

  return { state, dispatch };
}

export type SeatingDemo = ReturnType<typeof useSeatingDemo>;
