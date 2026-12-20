import { MAX_WISHES, WISH_LABEL, WISHES } from "@/features/venue/conditions";
import { addGuests, LIMITS, nextId, setRules, type Plan, type Rule } from "@/features/venue/plan";
import type { Wish } from "@/lib/api/generated";
import { cleanText, count } from "@/shared/text";

export type ImportedGuest = {
  alias: string;
  needsAccessible: boolean;
  wishes: Wish[];
  /** Guests with the same party name prefer to share a table. */
  party: string;
};

export type GuestImport = { guests: ImportedGuest[]; problems: string[] };

const YES = new Set(["yes", "y", "true", "1", "x"]);
const NO = new Set(["", "no", "n", "false", "0"]);
const PARTY_WEIGHT = 5;

/**
 * Reads a guest list. The first row may name the columns: name, accessible,
 * wishes and party. Without names, the first column is the guest's name.
 */
export function parseGuestCsv(text: string): GuestImport {
  const rows = splitCsv(text.replace(/^\uFEFF/, ""))
    .map((cells, i) => ({ cells, line: i + 1 }))
    .filter(({ cells }) => cells.some(Boolean));
  const header = rows[0]?.cells.map((cell) => cell.toLowerCase()) ?? [];
  const hasHeader = header.includes("name");
  const column = (name: string) => (hasHeader ? header.indexOf(name) : name === "name" ? 0 : -1);
  const columns = {
    name: column("name"),
    accessible: column("accessible"),
    wishes: column("wishes"),
    party: column("party"),
  };
  const problems: string[] = [];
  const guests = rows.slice(hasHeader ? 1 : 0).flatMap(({ cells, line }): ImportedGuest[] => {
    const cell = (index: number) => cleanText(cells[index] ?? "").trim();
    const alias = cell(columns.name);
    if (!alias) {
      problems.push(`Row ${line} has no name, so it was left out.`);
      return [];
    }
    if (alias.length > 80) {
      problems.push(`The name in row ${line} was shortened to 80 characters.`);
    }
    const accessible = cell(columns.accessible).toLowerCase();
    if (!YES.has(accessible) && !NO.has(accessible)) {
      problems.push(`Row ${line}: "${accessible}" is not yes or no, so it was read as no.`);
    }
    return [
      {
        alias: alias.slice(0, 80),
        needsAccessible: YES.has(accessible),
        wishes: readWishes(cell(columns.wishes), line, problems),
        party: cell(columns.party),
      },
    ];
  });
  return { guests, problems };
}

function readWishes(text: string, line: number, problems: string[]): Wish[] {
  const simplify = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  const found = new Set<Wish>();
  for (const part of text.split(/[;|/]/).map((item) => item.trim()).filter(Boolean)) {
    const wish = WISHES.find((name) =>
      [name, WISH_LABEL[name]].some((option) => simplify(option) === simplify(part)),
    );
    if (wish) found.add(wish);
    else problems.push(`Row ${line}: "${part}" is not a known wish, so it was left out.`);
  }
  if (found.size > MAX_WISHES) {
    problems.push(`Row ${line} has more than ${MAX_WISHES} wishes. The first ${MAX_WISHES} were kept.`);
  }
  return [...found].slice(0, MAX_WISHES);
}

/** Splits rows and cells. Quoted cells may contain commas, quotes and new lines. */
function splitCsv(text: string): string[][] {
  const delimiter = /^[^\n"]*;/.test(text) && !/^[^\n"]*,/.test(text) ? ";" : ",";
  const rows: string[][] = [[]];
  let cell = "";
  let isQuoted = false;
  const endCell = () => {
    rows[rows.length - 1].push(cell.trim());
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    if (isQuoted) {
      if (letter !== '"') cell += letter;
      else if (text[i + 1] === '"') cell += text[++i];
      else isQuoted = false;
    } else if (letter === '"' && cell.trim() === "") {
      cell = "";
      isQuoted = true;
    } else if (letter === delimiter) endCell();
    else if (letter === "\n") {
      endCell();
      rows.push([]);
    } else if (letter !== "\r") cell += letter;
  }
  endCell();
  return rows;
}

/** Adds the guests, and keeps each party together if it can. */
export function importGuests(plan: Plan, imported: ImportedGuest[]): Plan {
  const before = plan.snapshot.guests.length;
  const added = addGuests(
    plan,
    imported.map(({ alias, needsAccessible, wishes }) => ({ alias, needsAccessible, wishes })),
  );
  const rules: Rule[] = [...added.snapshot.rules];
  const lastOf = new Map<string, string>();
  added.snapshot.guests.slice(before).forEach(({ guestId }, i) => {
    const { party } = imported[i];
    if (!party) return;
    const last = lastOf.get(party);
    if (last) {
      rules.push({
        ruleId: nextId("rule", rules.map((rule) => rule.ruleId)),
        type: "PREFER_SAME",
        guestA: last,
        guestB: guestId,
        weight: PARTY_WEIGHT,
      });
    }
    lastOf.set(party, guestId);
  });
  return setRules(added, rules);
}

/** What an import would do, in one sentence. */
export function describeImport(plan: Plan, { guests }: GuestImport): string {
  const room = LIMITS.guest - plan.snapshot.guests.length;
  const added = Math.min(room, guests.length);
  if (guests.length === 0) return "There are no guests in this file.";
  return added < guests.length
    ? `Only ${count(added, "guest")} of ${guests.length} will fit. An event can have up to ${LIMITS.guest}.`
    : `${count(added, "guest")} will be added.`;
}
