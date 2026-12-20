"use client";

import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";

import {
  buildHall,
  TEMPLATE_FOR,
  TEMPLATES,
  type TemplateId,
} from "@/features/venue/templates";
import { withIdempotencyKey, type Idempotent } from "@/lib/api/client";
import type { CreateEventDTO, EventType } from "@/lib/api/generated";
import { PRIMARY_BUTTON } from "@/shared/ui/button-styles";
import { getErrorCopy } from "@/shared/ui/error-copy";

import { EVENT_TYPE_LABEL } from "./event-labels";
import { useCreateEvent } from "./event-mutations";
import { TemplatePicker } from "./template-picker";

const EVENT_TYPES = Object.keys(EVENT_TYPE_LABEL) as EventType[];

const FIELD =
  "mt-1.5 block min-h-11 w-full rounded-lg border border-control bg-surface px-3 py-2";

/**
 * Next.js keeps a page's state after leaving it. An unfinished form should come
 * back as it was, but a submitted one should start empty.
 */
export function EventForm() {
  const router = useRouter();
  const [formKey, setFormKey] = useState(0);
  const created = useRef(false);

  useLayoutEffect(
    () => () => {
      if (!created.current) return;
      created.current = false;
      setFormKey((key) => key + 1);
    },
    [],
  );

  return (
    <EventFields
      key={formKey}
      onCreated={(eventId) => {
        created.current = true;
        router.push(`/events/${eventId}`);
      }}
    />
  );
}

function EventFields({ onCreated }: { onCreated: (eventId: string) => void }) {
  const create = useCreateEvent();
  const [eventType, setEventType] = useState<EventType>("WEDDING");
  const [guests, setGuests] = useState("");
  /** Follows the event type until the organizer picks one. */
  const [picked, setPicked] = useState<TemplateId | null>(null);

  const templateId = picked ?? TEMPLATE_FOR[eventType];
  const { maxSeats } = TEMPLATES[templateId];
  const isBlank = templateId === "blank";
  // Stays on until the next page shows, so a second click cannot land.
  const isBusy = create.isPending || create.isSuccess;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = toCreateEvent(new FormData(event.currentTarget));
    const input =
      create.isError && isSameRequest(create.variables, body)
        ? create.variables
        : withIdempotencyKey(body);
    create.mutate(input, {
      onSuccess: (detail) => onCreated(detail.event.eventId),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-12">
      <div className="grid gap-6 sm:grid-cols-6">
        <Field label="Title" className="sm:col-span-6">
          <input
            name="title"
            required
            maxLength={120}
            // Spaces alone would pass `required`.
            pattern=".*\S.*"
            title="Enter a title"
            className={FIELD}
          />
        </Field>
        <Field label="Description" optional className="sm:col-span-6">
          <textarea
            name="description"
            rows={3}
            maxLength={1000}
            className={FIELD}
          />
        </Field>
        <Field label="Event type" className="sm:col-span-3">
          <select
            name="eventType"
            value={eventType}
            onChange={(event) => setEventType(event.target.value as EventType)}
            className={FIELD}
          >
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {EVENT_TYPE_LABEL[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Expected guests" optional className="sm:col-span-3">
          <input
            name="expectedGuests"
            type="number"
            min={1}
            max={10000}
            value={guests}
            onChange={(event) => setGuests(event.target.value)}
            className={FIELD}
          />
        </Field>
        <Field label="Date" optional className="sm:col-span-2">
          <input name="eventDate" type="date" className={FIELD} />
        </Field>
        <Field label="Starts" optional className="sm:col-span-2">
          <input name="startTime" type="time" className={FIELD} />
        </Field>
        <Field label="Ends" optional className="sm:col-span-2">
          <input name="endTime" type="time" className={FIELD} />
        </Field>
      </div>

      <div>
        <TemplatePicker value={templateId} onChange={setPicked} />
        {!isBlank && Number(guests) > maxSeats && (
          <p role="status" className="mt-4">
            This hall has room for {maxSeats} guests. It starts full, and the
            others will not have a seat.
          </p>
        )}
        {!isBlank && (
          <label className="mt-5 flex items-start gap-3">
            <input
              name="sampleGuests"
              type="checkbox"
              defaultChecked
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>
              Add sample guests
              <span className="block text-sm text-muted">
                Made-up guests who already have a seat, so you can try changes
                straight away.
              </span>
            </span>
          </label>
        )}
      </div>

      <div>
        {create.isError && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-600/40 p-4"
          >
            {getErrorCopy(create.error).message}
          </p>
        )}
        <button type="submit" disabled={isBusy} className={PRIMARY_BUTTON}>
          {isBusy ? "Creating…" : "Create event"}
        </button>
      </div>
    </form>
  );
}

type FieldProps = {
  label: string;
  optional?: boolean;
  className: string;
  children: ReactNode;
};

function Field({ label, optional, className, children }: FieldProps) {
  return (
    <label className={className}>
      <span className="font-medium">{label}</span>
      {optional && <span className="text-sm text-muted"> (optional)</span>}
      {children}
    </label>
  );
}

/** Turns the form into one request that saves the details, plan and hall. */
function toCreateEvent(form: FormData): CreateEventDTO {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const templateId = text("template") as TemplateId;
  const expectedGuests = Number(text("expectedGuests")) || null;
  const { layout, seating } = buildHall(templateId, {
    expectedGuests,
    sampleGuests: form.has("sampleGuests"),
  });

  return {
    snapshot: {
      schemaVersion: 1,
      title: cleanText(text("title")),
      ...seating,
    },
    info: {
      description: cleanText(text("description")),
      eventType: text("eventType") as EventType,
      eventDate: text("eventDate") || null,
      startTime: text("startTime") || null,
      endTime: text("endTime") || null,
      expectedGuests,
      templateId,
    },
    layout,
  };
}

/** The API refuses control characters, which pasted text and forms can contain. */
function cleanText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{Cc}\n]/gu, " ");
}

/**
 * Trying again after a timeout must not create the event twice, so the same
 * request keeps its key. An edited one is a new request.
 */
function isSameRequest(
  last: Idempotent<CreateEventDTO>,
  next: CreateEventDTO,
): boolean {
  const { idempotencyKey } = last;
  return JSON.stringify(last) === JSON.stringify({ ...next, idempotencyKey });
}
