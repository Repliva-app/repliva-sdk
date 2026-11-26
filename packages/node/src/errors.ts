export interface RateLimit {
  /** Requests allowed per window (120 a minute per key). */
  limit?: number;
  remaining?: number;
  /** Unix seconds when the window resets. */
  reset?: number;
  /** Seconds to wait before retrying. */
  retryAfter?: number;
}

export type ReplivaErrorCode =
  | "invalid_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "server_error"
  | "network_error"
  | "timeout"
  | (string & {});

const CODES: Record<number, ReplivaErrorCode> = {
  400: "invalid_request",
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  422: "invalid_request",
  429: "rate_limited",
};

/** An API request failed. `status` is 0 when no answer came back. */
export class ReplivaError extends Error {
  override name = "ReplivaError";
  readonly status: number;
  readonly code: ReplivaErrorCode;
  readonly rateLimit: RateLimit;
  /** Validation details, for `invalid_request`. */
  readonly issues?: unknown[];
  /** The parsed response body, when there was one. */
  readonly body?: unknown;

  constructor(
    message: string,
    init: {
      status: number;
      code?: ReplivaErrorCode;
      rateLimit?: RateLimit;
      issues?: unknown[];
      body?: unknown;
      cause?: unknown;
    },
  ) {
    super(message, { cause: init.cause });
    this.status = init.status;
    this.code =
      init.code ??
      CODES[init.status] ??
      (init.status >= 500 ? "server_error" : "invalid_request");
    this.rateLimit = init.rateLimit ?? {};
    this.issues = init.issues;
    this.body = init.body;
  }
}

const num = (value: string | null) => {
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

export function readRateLimit(headers: Headers): RateLimit {
  const rateLimit: RateLimit = {
    limit: num(headers.get("x-ratelimit-limit")),
    remaining: num(headers.get("x-ratelimit-remaining")),
    reset: num(headers.get("x-ratelimit-reset")),
    retryAfter: num(headers.get("retry-after")),
  };
  return Object.fromEntries(
    Object.entries(rateLimit).filter(([, v]) => v !== undefined),
  );
}
