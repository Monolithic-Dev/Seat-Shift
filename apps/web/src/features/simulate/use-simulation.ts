"use client";

import { useState } from "react";

import { useSubmitSolve } from "@/features/repair/repair-mutations";
import { withIdempotencyKey } from "@/lib/api/client";
import type { OptionDTO, SnapshotDTO, SolveResultDTO } from "@/lib/api/generated";

import type { Scenario } from "./scenarios";

export type Found = {
  result: SolveResultDTO;
  /** The plan these options start from. They are worthless for any other. */
  base: SnapshotDTO;
  scenarios: Scenario[];
};

/** Tries scenarios on a plan. Nothing is saved until an option is accepted. */
export function useSimulation(eventId: string, snapshot: SnapshotDTO, revision: number) {
  const submit = useSubmitSolve(eventId);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [answer, setAnswer] = useState<Found | null>(null);
  const [optionId, setOptionId] = useState<string | null>(null);
  const [view, setView] = useState<"before" | "after">("after");

  const found = answer?.base === snapshot && answer.scenarios === scenarios ? answer : null;
  const option = found?.result.options.find((item) => item.candidateId === optionId) ?? null;

  function solve() {
    setAnswer(null);
    submit.mutate(
      withIdempotencyKey({
        baseRevision: revision,
        changes: scenarios.flatMap((scenario) => scenario.changes),
      }),
      {
        onSuccess: (result) => {
          setAnswer({ result, base: snapshot, scenarios });
          setOptionId(result.options[0]?.candidateId ?? null);
          setView("after");
        },
      },
    );
  }

  return {
    scenarios,
    add: (scenario: Scenario) => setScenarios([...scenarios, scenario]),
    removeAt: (index: number) => setScenarios(scenarios.filter((_, i) => i !== index)),
    clear: () => {
      setScenarios([]);
      setAnswer(null);
      submit.reset();
    },
    solve,
    isSolving: submit.isPending,
    error: submit.error,
    found,
    option,
    chooseOption: (id: string) => {
      setOptionId(id);
      setView("after");
    },
    view,
    setView,
    /** The plan to show in the hall. */
    shown: found && option && view === "after" ? planWith(found, option) : snapshot,
  };
}

export type Simulation = ReturnType<typeof useSimulation>;

/** The whole plan as it would be with this option. */
export function planWith({ result, base }: Found, option: OptionDTO): SnapshotDTO {
  return { ...(result.postChangeFacts ?? base), assignments: option.assignments };
}
