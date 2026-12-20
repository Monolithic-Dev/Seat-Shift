"use client";

import type { ReactNode } from "react";

import { PAIR_LABEL } from "@/features/guests/guest-settings";
import { WISH_LABEL } from "@/features/venue/conditions";
import { seatNames } from "@/features/venue/plan";
import type { OptionDTO, SnapshotDTO } from "@/lib/api/generated";
import { count } from "@/shared/text";
import { SMALL_BUTTON, SMALL_PRIMARY_BUTTON } from "@/shared/ui/button-styles";
import { getErrorCopy } from "@/shared/ui/error-copy";

import { planWith, type Found, type Simulation } from "./use-simulation";

type ResultPanelProps = {
  simulation: Simulation;
  onAccept: (found: Found, option: OptionDTO) => void;
  isAccepting: boolean;
  acceptError: Error | null;
};

/** The plans that were found, what each one costs, and the choice between them. */
export function ResultPanel({ simulation, onAccept, isAccepting, acceptError }: ResultPanelProps) {
  const { found, option, isSolving, error, view, setView, chooseOption, clear } = simulation;

  if (isSolving) {
    return (
      <Message title="Looking for seats">
        This takes up to 8 seconds. Nothing changes until you accept a plan.
      </Message>
    );
  }
  if (error) {
    return <Message title="That did not work">{getErrorCopy(error).message}</Message>;
  }
  if (!found) {
    return (
      <Message title="No plan yet">
        Add what happens on the left, then find seats. You can compare the plans here before
        anything is saved.
      </Message>
    );
  }

  const { result } = found;
  if (result.status === "RUNNING") {
    return (
      <Message title="Still busy">
        Another search is running for this event. Try again in a few seconds.
      </Message>
    );
  }
  if (result.options.length === 0) {
    return (
      <Message title={result.status === "INFEASIBLE" ? "This cannot work" : "No plan found"}>
        {result.message}
        {result.conflict && result.conflict.issues.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-4">
            {result.conflict.issues.map(({ message }) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </Message>
    );
  }

  const isUnchanged =
    found.scenarios.length === 0 &&
    option?.movedCount === 0 &&
    option.assignments.length === found.base.assignments.length;
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold">
        {result.options.length === 1 ? "One plan found" : `${result.options.length} plans to choose from`}
      </h2>
      <fieldset className="space-y-2">
        <legend className="sr-only">Plans</legend>
        {result.options.map((item, i) => (
          <label
            key={item.candidateId}
            className="flex cursor-pointer gap-3 rounded-xl border border-line p-3 has-checked:border-primary has-checked:bg-primary/8"
          >
            <input
              type="radio"
              name="option"
              checked={item === option}
              onChange={() => chooseOption(item.candidateId)}
              className="mt-1 accent-primary"
            />
            <span className="text-sm">
              <span className="block font-medium">
                {nameOption(i, result.options.length)}
              </span>
              <span className="block">
                {item.movedCount === 0 ? "Nobody moves" : `${count(item.movedCount, "guest")} ${item.movedCount === 1 ? "moves" : "move"}`}
              </span>
              <span className="block text-muted">{describeCost(item)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {option && (
        <>
          <div role="group" aria-label="Compare" className="inline-flex rounded-full border border-control p-0.5">
            {(["before", "after"] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={view === name}
                onClick={() => setView(name)}
                className="min-h-8 rounded-full px-4 text-sm font-medium capitalize aria-pressed:bg-primary aria-pressed:text-on-primary"
              >
                {name}
              </button>
            ))}
          </div>
          {acceptError && (
            <p role="alert" className="text-sm text-together">
              {getErrorCopy(acceptError).message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {!isUnchanged && (
              <button
                type="button"
                disabled={isAccepting}
                onClick={() => onAccept(found, option)}
                className={SMALL_PRIMARY_BUTTON}
              >
                {isAccepting ? "Saving…" : "Use this plan"}
              </button>
            )}
            <button type="button" disabled={isAccepting} onClick={clear} className={SMALL_BUTTON}>
              {isUnchanged ? "Keep the plan as it is" : "Discard"}
            </button>
          </div>
          <OptionDetails base={found.base} after={planWith(found, option)} option={option} />
          <p className="text-xs text-muted">
            {option.solverStatus === "OPTIMAL"
              ? "No plan of this kind is better."
              : `The best plan found in ${Math.max(1, Math.round(result.elapsedMs / 1000))} seconds. A better one may exist.`}{" "}
            {result.message}
          </p>
        </>
      )}
    </div>
  );
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-1 text-sm text-muted">{children}</div>
    </div>
  );
}

function nameOption(index: number, total: number): string {
  if (total === 1) return "Best plan";
  if (index === 0) return "Fewest moves";
  return index === total - 1 ? "Happiest guests" : "In between";
}

function describeCost({ violations, unmetWishes }: OptionDTO): string {
  const parts = [
    violations.length > 0 && `${count(violations.length, "preference")} not met`,
    unmetWishes.length > 0 && `${count(unmetWishes.length, "wish", "wishes")} not met`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "Every preference and wish is met";
}

type OptionDetailsProps = { base: SnapshotDTO; after: SnapshotDTO; option: OptionDTO };

function OptionDetails({ base, after, option }: OptionDetailsProps) {
  const alias = new Map(after.guests.map((guest) => [guest.guestId, guest.alias]));
  const seat = seatNames(after);
  const rules = new Map(after.rules.map((rule) => [rule.ruleId, rule]));
  const hadSeat = new Set(base.assignments.map((item) => item.guestId));
  const arrivals = option.assignments.filter((item) => !hadSeat.has(item.guestId));

  return (
    <div className="space-y-4 border-t border-line pt-4 text-sm">
      <Group title="Moves">
        {option.moves.map(({ guestId, fromSeat, toSeat }) => (
          <li key={guestId}>
            {alias.get(guestId)}: {seat.get(fromSeat)} → {seat.get(toSeat)}
          </li>
        ))}
      </Group>
      <Group title="New seats">
        {arrivals.map(({ guestId, seatId }) => (
          <li key={guestId}>
            {alias.get(guestId)}: {seat.get(seatId)}
          </li>
        ))}
      </Group>
      <Group title="Preferences not met">
        {option.violations.map(({ ruleId }) => {
          const rule = rules.get(ruleId);
          if (!rule || rule.type === "LOCK") return null;
          return (
            <li key={ruleId}>
              {alias.get(rule.guestA)}: {PAIR_LABEL[rule.type].toLowerCase()}{" "}
              {alias.get(rule.guestB)}
            </li>
          );
        })}
      </Group>
      <Group title="Wishes not met">
        {option.unmetWishes.map(({ guestId, wish }) => (
          <li key={`${guestId} ${wish}`}>
            {alias.get(guestId)}: {WISH_LABEL[wish].toLowerCase()}
          </li>
        ))}
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  if (children.length === 0) return null;
  return (
    <details open={children.length <= 12}>
      <summary className="cursor-pointer font-medium">
        {title} ({children.length})
      </summary>
      <ul className="mt-1.5 space-y-1 text-muted">{children}</ul>
    </details>
  );
}
