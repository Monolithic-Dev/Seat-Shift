"use client";

import { useState } from "react";

import { describeSeats, MAX_WISHES, WISH_LABEL, WISHES } from "@/features/venue/conditions";
import {
  editGuest,
  guestsIn,
  nextId,
  removeGuests,
  seatGuest,
  seatNames,
  setRules,
  type Edit,
  type Plan,
  type Rule,
} from "@/features/venue/plan";
import type { GuestDTO } from "@/lib/api/generated";
import { SMALL_BUTTON } from "@/shared/ui/button-styles";
import { CheckboxField, FieldGroup, SelectField, TextField } from "@/shared/ui/fields";

type GuestSettingsProps = { plan: Plan; guestId: string; edit: Edit };

/** One guest: their needs, their wishes, their seat and who they sit with. */
export function GuestSettings({ plan, guestId, edit }: GuestSettingsProps) {
  const guest = plan.snapshot.guests.find((item) => item.guestId === guestId);
  if (!guest) return null;

  const seatId = plan.snapshot.assignments.find((item) => item.guestId === guestId)?.seatId ?? "";
  const names = seatNames(plan.snapshot);
  const taken = new Set(plan.snapshot.assignments.map((item) => item.seatId));
  const seats = plan.snapshot.seats
    .filter((seat) => seat.usable || seat.seatId === seatId)
    .map((seat): [string, string] => [
      seat.seatId,
      `${names.get(seat.seatId)}${taken.has(seat.seatId) && seat.seatId !== seatId ? " (swap)" : ""}`,
    ])
    .sort(([, a], [, b]) => a.localeCompare(b, undefined, { numeric: true }));
  const wishes = guest.wishes ?? [];
  const offered = seatId ? describeSeats(plan.layout, plan.snapshot).get(seatId)?.wishes : undefined;
  const needsBetterSeat =
    guest.needsAccessible &&
    seatId !== "" &&
    !plan.snapshot.seats.find((seat) => seat.seatId === seatId)?.accessible;

  return (
    <div key={guestId} className="space-y-5">
      <h2 className="text-lg font-semibold wrap-anywhere">{guest.alias}</h2>
      <TextField
        label="Name"
        value={guest.alias}
        maxLength={80}
        onChange={(alias) => edit((next) => editGuest(next, guestId, { alias }), `${guestId} name`)}
      />
      <SelectField
        label="Seat"
        value={seatId}
        options={[["", "No seat"], ...seats]}
        onChange={(next) => edit((plan) => seatGuest(plan, guestId, next || null))}
      />
      <div>
        <CheckboxField
          label="Needs an accessible seat"
          checked={guest.needsAccessible}
          onChange={(needsAccessible) => edit((next) => editGuest(next, guestId, { needsAccessible }))}
        />
        {needsBetterSeat && (
          <p className="text-sm text-together">This seat is not accessible.</p>
        )}
      </div>
      <FieldGroup title="Wishes">
        <p className="text-sm text-muted">
          Plans try to meet these, but do not have to. Choose up to {MAX_WISHES}.
        </p>
        <div>
          {WISHES.map((wish) => {
            const isChosen = wishes.includes(wish);
            const isUnmet = isChosen && offered !== undefined && !offered.has(wish);
            return (
              <CheckboxField
                key={wish}
                label={`${WISH_LABEL[wish]}${isUnmet ? " (not met here)" : ""}`}
                checked={isChosen}
                disabled={!isChosen && wishes.length >= MAX_WISHES}
                onChange={(on) =>
                  edit((next) =>
                    editGuest(next, guestId, {
                      wishes: on ? [...wishes, wish] : wishes.filter((item) => item !== wish),
                    }),
                  )
                }
              />
            );
          })}
        </div>
      </FieldGroup>
      <GuestRules plan={plan} guest={guest} edit={edit} />
      <div className="border-t border-line pt-4">
        <button
          type="button"
          className={SMALL_BUTTON}
          onClick={() => edit((next) => removeGuests(next, [guestId]))}
        >
          Delete guest
        </button>
      </div>
    </div>
  );
}

type PairType = Exclude<Rule["type"], "LOCK">;

export const PAIR_LABEL: Record<PairType, string> = {
  HARD_SAME: "Must share a table with",
  PREFER_SAME: "Would like to share a table with",
  HARD_DIFFERENT: "Must not share a table with",
  PREFER_DIFFERENT: "Would rather not share a table with",
};
const PREFERENCE_WEIGHT = 5;

/** A rule between two guests. Only a preference has a weight. */
export function pairRule(ruleId: string, type: PairType, guestA: string, guestB: string): Rule {
  return type === "PREFER_SAME" || type === "PREFER_DIFFERENT"
    ? { ruleId, type, guestA, guestB, weight: PREFERENCE_WEIGHT }
    : { ruleId, type, guestA, guestB };
}

function GuestRules({ plan, guest, edit }: { plan: Plan; guest: GuestDTO; edit: Edit }) {
  const [type, setType] = useState<PairType>("PREFER_SAME");
  const { guestId } = guest;
  const { rules, guests, assignments } = plan.snapshot;
  const seatId = assignments.find((item) => item.guestId === guestId)?.seatId;
  const mine = rules.filter((rule) => guestsIn(rule).includes(guestId));
  const aliases = new Map(guests.map((item) => [item.guestId, item.alias]));
  const isLocked = mine.some((rule) => rule.type === "LOCK");
  const others = guests
    .filter((item) => item.guestId !== guestId)
    .sort((a, b) => a.alias.localeCompare(b.alias, undefined, { numeric: true }));
  const newId = (plan: Plan) => nextId("rule", plan.snapshot.rules.map((rule) => rule.ruleId));
  const add = (rule: (ruleId: string) => Rule) =>
    edit((next) => setRules(next, [...next.snapshot.rules, rule(newId(next))]));

  return (
    <FieldGroup title="Rules">
      {seatId && (
        <CheckboxField
          label="Always keep this seat"
          checked={isLocked}
          onChange={(on) =>
            on
              ? add((ruleId) => ({ ruleId, type: "LOCK", guestId, seatId }))
              : edit((next) =>
                  setRules(
                    next,
                    next.snapshot.rules.filter(
                      (rule) => rule.type !== "LOCK" || rule.guestId !== guestId,
                    ),
                  ),
                )
          }
        />
      )}
      <ul className="space-y-1.5 text-sm">
        {mine.map((rule) =>
          rule.type === "LOCK" ? null : (
            <li key={rule.ruleId} className="flex items-start justify-between gap-2">
              <span>
                {PAIR_LABEL[rule.type]}{" "}
                {aliases.get(rule.guestA === guestId ? rule.guestB : rule.guestA)}
              </span>
              <button
                type="button"
                className="shrink-0 text-muted underline underline-offset-4 hover:text-ink"
                onClick={() =>
                  edit((next) =>
                    setRules(next, next.snapshot.rules.filter((item) => item.ruleId !== rule.ruleId)),
                  )
                }
              >
                Remove
              </button>
            </li>
          ),
        )}
      </ul>
      {others.length > 0 && (
        <div className="space-y-2">
          <SelectField label="Add a rule" value={type} options={PAIR_LABEL} onChange={setType} />
          <SelectField<string>
            label="Guest"
            value=""
            options={[["", "Choose a guest"], ...others.map((item): [string, string] => [item.guestId, item.alias])]}
            onChange={(other) => other && add((ruleId) => pairRule(ruleId, type, guestId, other))}
          />
        </div>
      )}
    </FieldGroup>
  );
}
