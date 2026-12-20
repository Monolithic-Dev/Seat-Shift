import { buildHall, type TemplateId } from "@/features/venue/templates";
import type { Plan } from "@/features/venue/plan";

/** A seated plan made from one of the starting halls. */
export function makePlan(expectedGuests = 40, template: TemplateId = "wedding"): Plan {
  const { layout, seating } = buildHall(template, { expectedGuests, sampleGuests: true });
  return {
    info: {
      description: "",
      eventType: "WEDDING",
      eventDate: null,
      startTime: null,
      endTime: null,
      expectedGuests,
      templateId: template,
    },
    snapshot: { schemaVersion: 1, title: "Garden wedding", ...seating },
    layout,
  };
}
