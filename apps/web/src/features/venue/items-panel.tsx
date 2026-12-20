import { isSame, listObjects, seatsAt, type ObjectKind, type Plan, type Selection } from "./plan";

type ItemsPanelProps = {
  plan: Plan;
  selected: Selection | null;
  onSelect: (selection: Selection) => void;
};

const GROUPS: [ObjectKind, string][] = [
  ["table", "Tables and rows"],
  ["service", "Services"],
  ["structure", "Stage, doors and building"],
  ["zone", "Areas"],
];

/** Everything in the hall as a list, so nothing needs a mouse to be found. */
export function ItemsPanel({ plan, selected, onSelect }: ItemsPanelProps) {
  const objects = listObjects(plan).sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { numeric: true }),
  );
  const row = (ref: Selection, label: string, detail?: string) => (
    <li key={`${ref.kind} ${ref.id}`}>
      <button
        type="button"
        aria-pressed={isSame(selected, ref)}
        onClick={() => onSelect(ref)}
        className="flex min-h-9 w-full items-baseline justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-ink/6 aria-pressed:bg-primary aria-pressed:text-on-primary"
      >
        <span className="min-w-0 truncate">{label}</span>
        {detail && <span className="shrink-0 text-xs opacity-70">{detail}</span>}
      </button>
    </li>
  );

  return (
    <div className="space-y-4">
      <ul>{row({ kind: "hall", id: "hall" }, plan.layout.hall.name, "The hall")}</ul>
      {GROUPS.map(([kind, title]) => {
        const group = objects.filter(({ ref }) => ref.kind === kind);
        if (group.length === 0) return null;
        return (
          <section key={kind}>
            <h3 className="text-sm font-semibold">{title}</h3>
            <ul className="mt-1">
              {group.map(({ ref, label }) =>
                row(
                  ref,
                  label,
                  kind === "table" ? `${seatsAt(plan, ref.id).length} seats` : undefined,
                ),
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
