# @repliva/node

Server-side SDK for [Repliva](https://repliva.app): the REST API, webhook verification and widget identity signing. No dependencies; Node 18+ (or any runtime with `fetch` and `node:crypto`).

```bash
npm install @repliva/node
```

## REST API

```ts
import { Repliva, ReplivaError } from "@repliva/node";

const repliva = new Repliva({ apiKey: process.env.REPLIVA_API_KEY! }); // rpx_live_…

const { conversations, nextCursor } = await repliva.conversations.list({ limit: 20 });
const page2 = await repliva.conversations.list({ limit: 20, cursor: nextCursor ?? undefined });
const { messages } = await repliva.conversations.messages(conversations[0].id);
const { contacts } = await repliva.contacts.list();

try {
  await repliva.messages.send({ conversationId: conversations[0].id, text: "Your order has shipped." });
} catch (error) {
  if (error instanceof ReplivaError) {
    // error.status (0 when no answer), error.code ("rate_limited", "not_found", "conflict"…),
    // error.rateLimit.retryAfter, error.issues
  }
}
```

Lists are newest first; pass `nextCursor` back as `cursor` until it is `null`. Each key may make 120 requests a minute. The full description is at `https://repliva.app/api/v1/openapi.json`.

## Webhooks

```ts
import { verifyWebhook, WebhookVerificationError } from "@repliva/node";

// Express: use express.raw({ type: "application/json" }) on this route.
const event = verifyWebhook(req.body, req.headers, process.env.REPLIVA_WEBHOOK_SECRET!);
// Fetch-style (Next.js route handlers, Hono, Workers):
const event2 = verifyWebhook(await request.text(), request.headers, secret);

if (event.event === "message.received") console.log(event.data.text);
```

`verifyWebhook(rawBody, headers, secret, { toleranceSec = 300 })` checks `x-repliva-signature` (`sha256=` + hex HMAC-SHA256 of `"{x-repliva-timestamp}.{body}"`) in constant time and rejects deliveries older than `toleranceSec`. It returns the typed `{ event, createdAt, data }` or throws `WebhookVerificationError` with a `code`: `missing_header`, `invalid_signature`, `timestamp_out_of_range` or `invalid_payload`. Headers may be a plain object (any case) or a Fetch `Headers`.

Events: `message.received`, `message.sent`, `conversation.handoff`, `appointment.booked`.

## Widget identity

```ts
import { signIdentity } from "@repliva/node";

const hash = signIdentity(user.id, process.env.REPLIVA_IDENTITY_SECRET!); // hex HMAC-SHA256(secret, String(id))
```

Pass `{ id, hash, name, email }` as the widget's `user`; never send the `wis_…` secret to the browser.

## License

MIT
