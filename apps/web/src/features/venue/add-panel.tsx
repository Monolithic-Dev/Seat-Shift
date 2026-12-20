import { CATALOG, DRAG_TYPE, type CatalogItem } from "./catalog";
import { whyFull, type Plan } from "./plan";

type AddPanelProps = { plan: Plan; onAdd: (item: CatalogItem) => void };

/** Everything that can be put in the hall. Click to add, or drag onto the floor. */
export function AddPanel({ plan, onAdd }: AddPanelProps) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">Click to add, or drag into the hall.</p>
      {CATALOG.map(({ title, items }) => {
        const full = whyFull(plan, items[0].object.kind);
        return (
          <section key={title}>
            <h3 className="text-sm font-semibold">{title}</h3>
            {full && <p className="mt-1 text-sm text-muted">{full}</p>}
            <ul className="mt-2 grid grid-cols-2 gap-1.5">
              {items.map((item) => (
                <li key={item.name}>
                  <button
                    type="button"
                    disabled={full !== null}
                    draggable={full === null}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(DRAG_TYPE, item.name);
                      event.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => onAdd(item)}
                    className="min-h-10 w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-left text-sm leading-tight hover:border-control hover:bg-ink/4 disabled:opacity-45"
                  >
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
