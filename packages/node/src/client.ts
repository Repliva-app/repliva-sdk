import { ReplivaError, readRateLimit } from "./errors";
import type {
  ContactList,
  ConversationList,
  MessageList,
  PageParams,
  SendMessageParams,
  SendMessageResult,
} from "./types";

export const DEFAULT_BASE_URL = "https://repliva.app";
const VERSION = "0.1.0";

export interface ReplivaOptions {
  /** A workspace API key, `rpx_live_…`, from Repliva → Settings → API. */
  apiKey: string;
  /** Where Repliva is served from. Defaults to https://repliva.app. */
  baseUrl?: string;
  /** Gives up on a request after this long. 30 seconds by default. */
  timeoutMs?: number;
  /** A fetch implementation, for tests or older runtimes. */
  fetch?: typeof fetch;
}

type Query = Record<string, string | number | undefined>;

/**
 * A client for the Repliva REST API (v1). Keep the API key on your server.
 *
 * ```ts
 * const repliva = new Repliva({ apiKey: process.env.REPLIVA_API_KEY! });
 * const { conversations } = await repliva.conversations.list({ limit: 10 });
 * ```
 */
export class Repliva {
  readonly #apiKey: string;
  readonly #baseUrl: string;
  readonly #timeoutMs: number;
  readonly #fetch: typeof fetch;

  constructor(options: ReplivaOptions) {
    if (!options?.apiKey)
      throw new Error("Repliva: `apiKey` is required (rpx_live_…).");
    this.#apiKey = options.apiKey;
    this.#baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.#timeoutMs = options.timeoutMs ?? 30_000;
    const fetcher = options.fetch ?? globalThis.fetch;
    if (!fetcher)
      throw new Error("Repliva: no fetch available; pass `fetch` (Node 18+).");
    this.#fetch = fetcher;
  }

  readonly contacts = {
    /** The most recently seen contacts first. */
    list: (params: PageParams = {}) =>
      this.request<ContactList>("GET", "/api/v1/contacts", {
        query: page(params),
      }),
  };

  readonly conversations = {
    /** The most recently active conversations first. */
    list: (params: PageParams = {}) =>
      this.request<ConversationList>("GET", "/api/v1/conversations", {
        query: page(params),
      }),
    /** A conversation's messages, newest first. */
    messages: (conversationId: string, params: PageParams = {}) =>
      this.request<MessageList>(
        "GET",
        `/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`,
        { query: page(params) },
      ),
  };

  readonly messages = {
    /**
     * Sends a message into an existing conversation. Only contacts who have
     * written first can be messaged, and never one who opted out (409).
     */
    send: (params: SendMessageParams) =>
      this.request<SendMessageResult>("POST", "/api/v1/messages", {
        body: { conversationId: params.conversationId, text: params.text },
      }),
  };

  private async request<T>(
    method: "GET" | "POST",
    path: string,
    { query, body }: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    const url = new URL(this.#baseUrl + path);
    for (const [key, value] of Object.entries(query ?? {}))
      if (value !== undefined) url.searchParams.set(key, String(value));
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.#apiKey}`,
      accept: "application/json",
      "user-agent": `repliva-node/${VERSION}`,
    };
    if (body !== undefined) headers["content-type"] = "application/json";

    let response: Response;
    try {
      response = await this.#fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (cause) {
      const timedOut =
        cause instanceof Error &&
        (cause.name === "TimeoutError" || cause.name === "AbortError");
      throw new ReplivaError(
        timedOut
          ? `Repliva did not answer within ${this.#timeoutMs} ms.`
          : "Could not reach Repliva.",
        { status: 0, code: timedOut ? "timeout" : "network_error", cause },
      );
    }

    const text = await response.text();
    let parsed: unknown;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = text;
    }
    if (!response.ok) {
      const data = (parsed ?? {}) as {
        error?: unknown;
        code?: unknown;
        issues?: unknown;
      };
      throw new ReplivaError(
        typeof data.error === "string"
          ? data.error
          : `Repliva answered ${response.status}.`,
        {
          status: response.status,
          code: typeof data.code === "string" ? data.code : undefined,
          issues: Array.isArray(data.issues) ? data.issues : undefined,
          rateLimit: readRateLimit(response.headers),
          body: parsed,
        },
      );
    }
    return parsed as T;
  }
}

const page = ({ limit, cursor }: PageParams): Query => ({ limit, cursor });
