import { mutationOptions, useMutation } from "@tanstack/react-query";

import { apiPath, apiRequest } from "@/lib/api/client";
import type {
  ExportResultDTO,
  ExportRevisionFormat,
} from "@/lib/api/generated";

type ExportRevisionInput = { revision: number; format: ExportRevisionFormat };

function exportRevision(
  eventId: string,
  { revision, format }: ExportRevisionInput,
): Promise<ExportResultDTO> {
  return apiRequest(
    apiPath("events", eventId, "revisions", revision, "export"),
    { method: "POST", query: { format } },
  );
}

/** A mutation, not a query: the signed link is private and lasts five minutes. */
export function exportRevisionMutation(eventId: string) {
  return mutationOptions({
    mutationFn: (input: ExportRevisionInput) => exportRevision(eventId, input),
    gcTime: 0,
  });
}

export function useExportRevision(eventId: string) {
  return useMutation(exportRevisionMutation(eventId));
}
