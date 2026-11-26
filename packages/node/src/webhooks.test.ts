import { describe, expect, it } from "vitest";
import {
  signIdentity,
  signWebhook,
  verifyWebhook,
  WebhookVerificationError,
} from "./index";

const secret = "whsec_test";
const now = 1_700_000_000;
const body = JSON.stringify({
  event: "message.received",
  createdAt: "2023-11-14T22:13:20.000Z",
  data: {
    conversationId: "c1",
    messageId: "m1",
    contact: { id: "k1", name: "Ada", phone: null },
    text: "Bonjour — ça va ?",
    media: null,
  },
});

/** Headers as Repliva sends them with every webhook. */
const headersFor = (raw: string, timestamp = now, key = secret) => ({
  "content-type": "application/json",
  "x-repliva-event": "message.received",
  "x-repliva-timestamp": String(timestamp),
  "x-repliva-signature": signWebhook(key, timestamp, raw),
});

const codeOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(WebhookVerificationError);
    return (error as WebhookVerificationError).code;
  }
  throw new Error("expected a WebhookVerificationError");
};

describe("signWebhook", () => {
  it("matches the server's sha256=HMAC(secret, timestamp.body)", () => {
    expect(signWebhook(secret, now, '{"event":"message.received"}')).toBe(
      "sha256=5618156c98e72a18fa973b562ff44de2eca640beaa2b8e040aab1e5e062859e8",
    );
  });
});

describe("verifyWebhook", () => {
  it("accepts a valid delivery and returns the parsed event", () => {
    const event = verifyWebhook(body, headersFor(body), secret, { now });
    expect(event.event).toBe("message.received");
    if (event.event === "message.received")
      expect(event.data.text).toBe("Bonjour — ça va ?");
  });

  it("accepts a Buffer body, a Fetch Headers object and any header case", () => {
    const raw = Buffer.from(body, "utf8");
    expect(
      verifyWebhook(raw, new Headers(headersFor(body)), secret, { now }).event,
    ).toBe("message.received");
    const upper = Object.fromEntries(
      Object.entries(headersFor(body)).map(([k, v]) => [k.toUpperCase(), v]),
    );
    expect(verifyWebhook(raw, upper, secret, { now }).event).toBe(
      "message.received",
    );
  });

  it("rejects a tampered body", () => {
    const tampered = body.replace("Bonjour", "Bonsoir");
    expect(
      codeOf(() => verifyWebhook(tampered, headersFor(body), secret, { now })),
    ).toBe("invalid_signature");
  });

  it("rejects the wrong secret and a malformed signature", () => {
    expect(
      codeOf(() =>
        verifyWebhook(body, headersFor(body), "whsec_other", { now }),
      ),
    ).toBe("invalid_signature");
    expect(
      codeOf(() =>
        verifyWebhook(
          body,
          { ...headersFor(body), "x-repliva-signature": "sha256=abc" },
          secret,
          { now },
        ),
      ),
    ).toBe("invalid_signature");
  });

  it("rejects a re-signed timestamp that does not match", () => {
    const headers = {
      ...headersFor(body),
      "x-repliva-timestamp": String(now + 1),
    };
    expect(codeOf(() => verifyWebhook(body, headers, secret, { now }))).toBe(
      "invalid_signature",
    );
  });

  it("rejects a stale or future delivery outside the tolerance", () => {
    const old = headersFor(body, now - 301);
    expect(codeOf(() => verifyWebhook(body, old, secret, { now }))).toBe(
      "timestamp_out_of_range",
    );
    const future = headersFor(body, now + 301);
    expect(codeOf(() => verifyWebhook(body, future, secret, { now }))).toBe(
      "timestamp_out_of_range",
    );
    expect(
      verifyWebhook(body, old, secret, { now, toleranceSec: 600 }).event,
    ).toBe("message.received");
  });

  it("rejects missing headers and parsed bodies", () => {
    const { "x-repliva-signature": _, ...unsigned } = headersFor(body);
    expect(codeOf(() => verifyWebhook(body, unsigned, secret, { now }))).toBe(
      "missing_header",
    );
    expect(
      codeOf(() =>
        verifyWebhook(
          JSON.parse(body) as unknown as string,
          headersFor(body),
          secret,
          { now },
        ),
      ),
    ).toBe("invalid_payload");
  });
});

describe("signIdentity", () => {
  it("is hex HMAC-SHA256(secret, String(id))", () => {
    const expected =
      "5e071b911c66d39e1ceab497f2f2ccdd6a53e6af91b5046ecef2548992a532bf";
    expect(signIdentity(42, "wis_test_secret")).toBe(expected);
    expect(signIdentity("42", "wis_test_secret")).toBe(expected);
    expect(signIdentity(43, "wis_test_secret")).not.toBe(expected);
  });

  it("requires a secret", () => {
    expect(() => signIdentity(1, "")).toThrow();
  });
});
