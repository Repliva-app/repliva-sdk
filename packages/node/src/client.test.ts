import { describe, expect, it, vi } from "vitest";
import { Repliva, ReplivaError } from "./index";

const apiKey = "rpx_live_test_key_0123456789abcdef";

function client(response: Response | Error) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  return {
    fetch,
    repliva: new Repliva({ apiKey, baseUrl: "https://example.test/", fetch }),
  };
}

const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    ...init,
  });

const sent = (fetch: ReturnType<typeof client>["fetch"]) => {
  const [url, init] = fetch.mock.calls[0] ?? [];
  return { url: String(url), init: init as RequestInit };
};

describe("Repliva client", () => {
  it("lists contacts with a bearer key, limit and cursor", async () => {
    const { fetch, repliva } = client(json({ contacts: [], nextCursor: null }));
    await expect(
      repliva.contacts.list({ limit: 10, cursor: "abc" }),
    ).resolves.toEqual({ contacts: [], nextCursor: null });
    const { url, init } = sent(fetch);
    expect(url).toBe(
      "https://example.test/api/v1/contacts?limit=10&cursor=abc",
    );
    expect(init.method).toBe("GET");
    expect((init.headers as Record<string, string>).authorization).toBe(
      `Bearer ${apiKey}`,
    );
  });

  it("reads a conversation's messages", async () => {
    const { fetch, repliva } = client(json({ messages: [], nextCursor: null }));
    await repliva.conversations.messages("c/1");
    expect(sent(fetch).url).toBe(
      "https://example.test/api/v1/conversations/c%2F1/messages",
    );
  });

  it("sends a message as JSON", async () => {
    const { fetch, repliva } = client(
      json({ message: { id: "m1", status: "queued" } }),
    );
    const result = await repliva.messages.send({
      conversationId: "c1",
      text: "Hi",
    });
    expect(result.message.status).toBe("queued");
    const { url, init } = sent(fetch);
    expect(url).toBe("https://example.test/api/v1/messages");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      conversationId: "c1",
      text: "Hi",
    });
  });

  it("throws ReplivaError with the status, code and rate-limit headers", async () => {
    const { repliva } = client(
      json(
        { error: "Too many requests. Try again in a minute." },
        {
          status: 429,
          headers: {
            "retry-after": "30",
            "x-ratelimit-limit": "120",
            "x-ratelimit-remaining": "0",
          },
        },
      ),
    );
    const error = await repliva.conversations.list().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ReplivaError);
    expect(error).toMatchObject({
      status: 429,
      code: "rate_limited",
      message: "Too many requests. Try again in a minute.",
      rateLimit: { retryAfter: 30, limit: 120, remaining: 0 },
    });
  });

  it("maps validation errors and network failures", async () => {
    const invalid = client(
      json(
        { error: "Invalid request", issues: [{ path: ["text"] }] },
        { status: 400 },
      ),
    );
    await expect(
      invalid.repliva.messages.send({ conversationId: "x", text: "" }),
    ).rejects.toMatchObject({
      code: "invalid_request",
      issues: [{ path: ["text"] }],
    });

    const offline = client(new TypeError("fetch failed"));
    await expect(offline.repliva.contacts.list()).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });

  it("requires an API key", () => {
    expect(() => new Repliva({ apiKey: "" })).toThrow("apiKey");
  });
});
