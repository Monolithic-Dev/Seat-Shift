import { ErrorCode, type ErrorEnvelope, type Issue } from "@/lib/api/generated";

/** API codes, plus failures where no valid API response arrived. */
export type ApiErrorCode =
  | ErrorCode
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "UNEXPECTED_RESPONSE";

type ApiErrorInit = {
  code: ApiErrorCode;
  message: string;
  /** `null` when no response arrived. */
  status: number | null;
  requestId?: string | null;
  issues?: Issue[];
  cause?: unknown;
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number | null;
  readonly requestId: string | null;
  readonly issues: Issue[];

  constructor(init: ApiErrorInit) {
    super(init.message, { cause: init.cause });
    this.name = "ApiError";
    this.code = init.code;
    this.status = init.status;
    this.requestId = init.requestId ?? null;
    this.issues = init.issues ?? [];
  }

  /** Repeating the same read later may succeed. */
  get isTransient(): boolean {
    if (this.status === null || this.status === 429) return true;
    return this.status >= 500 && this.code !== ErrorCode.VERIFY_FAILED;
  }

  /**
   * A write may or may not have been saved. Recover by sending the same body
   * with the same idempotency key, never with a new one.
   */
  get isOutcomeUnknown(): boolean {
    return (
      this.status === null ||
      this.status === 502 ||
      this.status === 504 ||
      this.code === "UNEXPECTED_RESPONSE"
    );
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: ErrorCode.INVALID_INPUT,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  413: ErrorCode.PAYLOAD_TOO_LARGE,
  422: ErrorCode.INVALID_INPUT,
  429: ErrorCode.RATE_LIMITED,
  503: ErrorCode.DEPENDENCY_UNAVAILABLE,
};

function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  if (typeof body !== "object" || body === null) return false;
  const { code, message, requestId, issues } = body as Partial<ErrorEnvelope>;
  return (
    typeof code === "string" &&
    Object.hasOwn(ErrorCode, code) &&
    typeof message === "string" &&
    typeof requestId === "string" &&
    Array.isArray(issues)
  );
}

/** API Gateway can reject a request before the app does, in its own format. */
export function errorFromResponse(response: Response, body: unknown): ApiError {
  if (isErrorEnvelope(body)) {
    return new ApiError({ ...body, status: response.status });
  }
  return new ApiError({
    code:
      CODE_BY_STATUS[response.status] ??
      (response.status >= 500
        ? ErrorCode.INTERNAL_ERROR
        : "UNEXPECTED_RESPONSE"),
    message: `Request failed with status ${response.status}.`,
    status: response.status,
    requestId: response.headers.get("X-Request-Id"),
  });
}
