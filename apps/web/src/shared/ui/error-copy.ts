import { isApiError, type ApiErrorCode } from "@/lib/api/client";

type ErrorCopy = { message: string; canRetry: boolean };

const UNAVAILABLE: ErrorCopy = {
  message: "SeatShift is unavailable right now. Try again shortly.",
  canRetry: true,
};

const COPY: Record<ApiErrorCode, ErrorCopy> = {
  UNAUTHENTICATED: {
    message: "Your session has expired. Sign in again.",
    canRetry: false,
  },
  // One message for both, so it does not reveal that another owner exists.
  FORBIDDEN: { message: "This event cannot be opened.", canRetry: false },
  NOT_FOUND: { message: "This event cannot be opened.", canRetry: false },
  INVALID_INPUT: {
    message: "Some of the details are not valid. Check them and try again.",
    canRetry: false,
  },
  STALE_REVISION: {
    message: "A newer version exists. Reload it and review your changes.",
    canRetry: false,
  },
  RESULT_EXPIRED: {
    message: "These repair options have expired. Generate new ones.",
    canRetry: false,
  },
  IDEMPOTENCY_MISMATCH: {
    message: "This action was already used for a different change. Start again.",
    canRetry: false,
  },
  REQUEST_IN_PROGRESS: {
    message: "This request is still running. Check again shortly.",
    canRetry: true,
  },
  RATE_LIMITED: {
    message: "The request limit has been reached. Wait before trying again.",
    canRetry: true,
  },
  VERIFY_FAILED: {
    message: "The repair could not be verified. The saved plan is unchanged.",
    canRetry: false,
  },
  EXPORT_UNAVAILABLE: {
    message: "The export could not be prepared. Try again.",
    canRetry: true,
  },
  FEATURE_DISABLED: {
    message: "This feature is turned off.",
    canRetry: false,
  },
  PAYLOAD_TOO_LARGE: {
    message: "This plan is larger than SeatShift supports.",
    canRetry: false,
  },
  NETWORK_ERROR: {
    message: "SeatShift could not be reached. Check your connection.",
    canRetry: true,
  },
  TIMEOUT: {
    message: "SeatShift took too long to answer. Try again.",
    canRetry: true,
  },
  DEPENDENCY_UNAVAILABLE: UNAVAILABLE,
  INTERNAL_ERROR: UNAVAILABLE,
  UNEXPECTED_RESPONSE: UNAVAILABLE,
};

/** Text that is safe to show. Raw error messages stay out of the page. */
export function getErrorCopy(
  error: Error,
): ErrorCopy & { requestId: string | null } {
  if (!isApiError(error)) return { ...UNAVAILABLE, requestId: null };
  return { ...COPY[error.code], requestId: error.requestId };
}
