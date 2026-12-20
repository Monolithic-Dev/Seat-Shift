import type { Edit, Plan } from "@/features/venue/plan";
import type { EventType } from "@/lib/api/generated";
import { NumberField, SelectField, TextField } from "@/shared/ui/fields";

import { EVENT_TYPE_LABEL } from "./event-labels";

const DATE_INPUT =
  "block min-h-9 w-full rounded-lg border border-control bg-surface px-2.5 py-1 text-sm";

/** The title, description, date and time of an event that already exists. */
export function EventDetailsForm({ plan, edit }: { plan: Plan; edit: Edit }) {
  const { info, snapshot } = plan;
  const set = (patch: Partial<typeof info>, tag: string) =>
    edit((next) => ({ ...next, info: { ...next.info, ...patch } }), `event ${tag}`);
  const when = (name: "eventDate" | "startTime" | "endTime", label: string) => (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input
        type={name === "eventDate" ? "date" : "time"}
        value={info[name] ?? ""}
        onChange={({ target }) => set({ [name]: target.value || null }, name)}
        className={DATE_INPUT}
      />
    </label>
  );
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">About this event</h2>
      <TextField
        label="Title"
        value={snapshot.title}
        maxLength={120}
        onChange={(title) =>
          edit((next) => ({ ...next, snapshot: { ...next.snapshot, title } }), "event title")
        }
      />
      <TextField
        label="Description"
        value={info.description}
        maxLength={1000}
        rows={3}
        canBeEmpty
        onChange={(description) => set({ description }, "description")}
      />
      <div className="grid grid-cols-2 gap-2">
        <SelectField<EventType>
          label="Event type"
          value={info.eventType}
          options={EVENT_TYPE_LABEL}
          onChange={(eventType) => set({ eventType }, "type")}
        />
        <NumberField
          label="Expected guests"
          min={1}
          max={10000}
          value={info.expectedGuests}
          onChange={(guests) => set({ expectedGuests: Math.round(guests) }, "guests")}
          onClear={() => set({ expectedGuests: null }, "guests")}
        />
      </div>
      {when("eventDate", "Date")}
      <div className="grid grid-cols-2 gap-2">
        {when("startTime", "Starts")}
        {when("endTime", "Ends")}
      </div>
    </div>
  );
}
