import { HallPlan } from "@/features/venue/hall-plan";
import {
  buildHall,
  TEMPLATE_IDS,
  TEMPLATES,
  type TemplateId,
} from "@/features/venue/templates";

const PREVIEWS = TEMPLATE_IDS.map((id) => {
  const { layout, seating } = buildHall(id, {
    expectedGuests: null,
    sampleGuests: false,
  });
  return { id, ...TEMPLATES[id], layout, seats: seating.seats };
});

type TemplatePickerProps = {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
};

export function TemplatePicker({ value, onChange }: TemplatePickerProps) {
  return (
    <fieldset>
      <legend className="font-display text-2xl font-semibold">
        Starting hall
      </legend>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {PREVIEWS.map(({ id, name, detail, layout, seats }) => (
          <label
            key={id}
            className="flex cursor-pointer flex-col gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors duration-200 hover:border-control has-checked:border-primary has-checked:bg-primary/8 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-(--focus)"
          >
            <input
              type="radio"
              name="template"
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            <HallPlan layout={layout} seats={seats} className="h-32 w-full" />
            <span>
              <span className="block font-semibold">{name}</span>
              <span className="block text-sm text-muted">{detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
