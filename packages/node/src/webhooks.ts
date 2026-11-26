import { createHmac, timingSafeEqual } from "node:crypto";
import type { WebhookEvent } from "./types";

/**
 * Header names (lower case) Repliva sends with each webhook delivery:
 *   x-repliva-signature: sha256=<hex HMAC-SHA256(secret, "{timestamp}.{body}")>
 *   x-repliva-timestamp: unix seconds
 *   x-repliva-event:     the event name
 */
export const SIGNATURE_HEADER = "x-repliva-signature";
export const TIMESTAMP_HEADER = "x-repliva-timestamp";
export const EVENT_HEADER = "x-repliva-event";

export type WebhookVerificationErrorCode =
  | "missing_header"
  | "invalid_signature"
  | "timestamp_out_of_range"
  | "invalid_payload";

export class WebhookVerificationError extends Error {
  override name = "WebhookVerificationError";
  constructor(
    readonly code: WebhookVerificationErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** A Fetch `Headers`, or Node's `req.headers` (any case). */
export type HeadersLike =
  | Headers
  | { get(name: string): string | null }
  | Record<string, string | string[] | undefined>;

export interface VerifyWebhookOptions {
  /**
   * How old (or far in the future) a delivery may be, in seconds, to stop
   * replays. 300 by default; `Infinity` turns the check off.
   */
  toleranceSec?: number;
  /** The current time in unix seconds, for tests. */
  now?: number;
}

function header(headers: HeadersLike, name: string): string | undefined {
  if (typeof (headers as Headers).get === "function")
    return (headers as Headers).get(name) ?? undefined;
  const record = headers as Record<string, string | string[] | undefined>;
  const key = Object.keys(record).find((k) => k.toLowerCase() === name);
  const value = key === undefined ? undefined : record[key];
  return Array.isArray(value) ? value[0] : value;
}

const toBytes = (body: string | Uint8Array) =>
  typeof body === "string" ? Buffer.from(body, "utf8") : Buffer.from(body);

/** "sha256=<hex>" for this body, as Repliva signs it. */
export function signWebhook(
  secret: string,
  timestamp: number | string,
  rawBody: string | Uint8Array,
): string {
  const hmac = createHmac("sha256", secret);
  hmac.update(`${timestamp}.`);
  hmac.update(toBytes(rawBody));
  return `sha256=${hmac.digest("hex")}`;
}

/**
 * Checks that a webhook delivery came from Repliva and is recent, and returns
 * its parsed payload. Throws `WebhookVerificationError` otherwise — answer
 * 400 then. Pass the body exactly as received (before any JSON parsing).
 *
 * ```ts
 * app.post("/webhooks/repliva", express.raw({ type: "application/json" }), (req, res) => {
 *   const event = verifyWebhook(req.body, req.headers, process.env.REPLIVA_WEBHOOK_SECRET!);
 *   …
 * });
 * ```
 */
export function verifyWebhook(
  rawBody: string | Uint8Array,
  headers: HeadersLike,
  secret: string,
  { toleranceSec = 300, now }: VerifyWebhookOptions = {},
): WebhookEvent {
  if (!secret)
    throw new Error("Repliva: a webhook secret (whsec_…) is required.");
  if (typeof rawBody !== "string" && !(rawBody instanceof Uint8Array))
    throw new WebhookVerificationError(
      "invalid_payload",
      "Pass the raw request body (string or Buffer), not parsed JSON.",
    );
  const signature = header(headers, SIGNATURE_HEADER)?.trim();
  const timestamp = header(headers, TIMESTAMP_HEADER)?.trim();
  if (!signature || !timestamp)
    throw new WebhookVerificationError(
      "missing_header",
      `Missing ${signature ? TIMESTAMP_HEADER : SIGNATURE_HEADER} header.`,
    );
  if (!/^\d{1,12}$/.test(timestamp))
    throw new WebhookVerificationError(
      "invalid_signature",
      "Malformed timestamp header.",
    );

  const given = /^sha256=([0-9a-f]{64})$/i.exec(signature)?.[1];
  const expected = signWebhook(secret, timestamp, rawBody).slice(7);
  if (
    !given ||
    !timingSafeEqual(
      Buffer.from(given.toLowerCase(), "hex"),
      Buffer.from(expected, "hex"),
    )
  )
    throw new WebhookVerificationError(
      "invalid_signature",
      "The signature does not match this body and secret.",
    );

  const current = now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(current - Number(timestamp)) > toleranceSec)
    throw new WebhookVerificationError(
      "timestamp_out_of_range",
      "The delivery is too old (or from the future) to be accepted.",
    );

  let payload: WebhookEvent;
  try {
    payload = JSON.parse(toBytes(rawBody).toString("utf8")) as WebhookEvent;
  } catch {
    throw new WebhookVerificationError(
      "invalid_payload",
      "The body is not JSON.",
    );
  }
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.event !== "string"
  )
    throw new WebhookVerificationError(
      "invalid_payload",
      "The body is not a Repliva event.",
    );
  return payload;
}
