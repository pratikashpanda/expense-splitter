/** Every failed request becomes one of these, so screens handle one error type. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  if (typeof body !== "object" || body === null || !("error" in body)) {
    return false;
  }
  const { error } = body;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    "message" in error &&
    typeof error.message === "string"
  );
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/** Calls the API and returns the JSON reply. `path` is the server's own path. */
export async function api<T>(
  path: string,
  { method = "GET", body, headers = {}, signal }: RequestOptions = {},
): Promise<T> {
  const init: RequestInit = { method, headers: { ...headers } };
  if (signal) init.signal = signal;
  if (body !== undefined) {
    init.headers = { ...headers, "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (err) {
    // A cancelled request is not a failure, so TanStack Query must see it as is.
    if (signal?.aborted) throw err;
    throw new ApiError(0, "NETWORK", "Can't reach the server. Try again.");
  }

  // Some replies have no JSON: 204, or a proxy error while the API is down.
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!response.ok) {
    if (isApiErrorBody(data)) {
      const { code, message, details } = data.error;
      throw new ApiError(response.status, code, message, details);
    }
    throw new ApiError(
      response.status,
      "UNAVAILABLE",
      "The server isn't responding properly. Try again.",
    );
  }

  return data as T;
}
