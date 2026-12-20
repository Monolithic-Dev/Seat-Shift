import type { EventSummaryDTO, EventType } from "@/lib/api/generated";

export const STATUS_LABEL: Record<EventSummaryDTO["status"], string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  DELETING: "Deleting…",
};

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  WEDDING: "Wedding",
  CORPORATE: "Corporate",
  CONFERENCE: "Conference",
  NETWORKING: "Networking",
  OTHER: "Other event",
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** Takes `YYYY-MM-DD`. A bare date would parse as UTC and can show a day early. */
export function formatEventDate(date: string): string {
  return dateFormat.format(new Date(`${date}T00:00`));
}
