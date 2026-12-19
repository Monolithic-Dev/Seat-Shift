import { ApiError, errorFromResponse } from "./api-error";

/** The API itself stops at 29 seconds, so waiting longer cannot help. */
const REQUEST_TIMEOUT_MS = 29_000;

type AccessTokenSource = () => string | null | Promise<string | null>;

let getAccessToken: AccessTokenSource = () => null;

/**
 * Lets the auth layer supply a bearer token. The token stays in that layer's
 * memory. Nothing sets a source yet: the web app signs in with Clerk, but the
 * API still verifies Cognito tokens. Until it accepts Clerk's, requests are
 * anonymous, which the local API accepts with AUTH_MODE=local_bypass.
 */
export function setAccessTokenSource(source: AccessTokenSource): void {
  getAccessToken = source;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  query?: Record<string, string | number | null | undefined>;
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
};

function buildUrl(path: string, query: RequestOptions["query"] = {}): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!baseUrl) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not set. Copy apps/web/.env.example to apps/web/.env.local.",
    );
  }
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) params.set(name, String(value));
  }
  const search = params.size > 0 ? `?${params}` : "";
  return `${baseUrl.replace(/\/+$/, "")}${path}${search}`;
}

/** Builds a path from its segments, encoding each one. */
export function apiPath(...segments: (string | number)[]): string {
  return segments
    .map((segment) => `/${encodeURIComponent(String(segment))}`)
    .join("");
}

/**
 * Sends one request and returns its JSON body. Every failure is an `ApiError`,
 * except cancellation by the caller, which rethrows the abort reason.
 */
export async function apiRequest<T>(
  path: string,
  { method = "GET", query, body, idempotencyKey, signal }: RequestOptions = {},
): Promise<T> {
  const url = buildUrl(path, query);
  const token = await getAccessToken();

  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);

  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    text = await response.text();
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError({
      code: timeout.aborted ? "TIMEOUT" : "NETWORK_ERROR",
      message: timeout.aborted
        ? "The request timed out."
        : "The API could not be reached.",
      status: null,
      cause,
    });
  }

  const parsed = parseJson(text);
  if (!response.ok) throw errorFromResponse(response, parsed);
  if (parsed === undefined) {
    throw new ApiError({
      code: "UNEXPECTED_RESPONSE",
      message: "The API returned a response that is not JSON.",
      status: response.status,
      requestId: response.headers.get("X-Request-Id"),
    });
  }
  return parsed as T;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
