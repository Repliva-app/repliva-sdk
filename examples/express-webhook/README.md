# Repliva webhooks with Express

Receives Repliva webhook events, checks their signature with `verifyWebhook` from `@repliva/node`, and answers a handoff through the API.

```bash
cp .env.example .env   # then fill in your webhook secret (and, optionally, an API key)
npm install
npm start
```

Repliva only delivers to public HTTPS addresses, so expose the server with a tunnel (for example `cloudflared tunnel --url http://localhost:4000`) and add `https://<tunnel>/webhooks/repliva` in Repliva → Settings → Webhooks.

What [`server.js`](server.js) shows:

- **Raw body.** `express.raw()` keeps the exact bytes Repliva signed. If `express.json()` runs first, the signature check fails.
- **Verification.** `verifyWebhook(rawBody, req.headers, secret)` checks `x-repliva-signature` (HMAC-SHA256 of `"{timestamp}.{body}"`) in constant time, rejects deliveries more than 5 minutes old, and returns the typed event. It throws `WebhookVerificationError` with a `code` otherwise; answer 400.
- **Answer fast.** Repliva waits 8 seconds; respond first, then do slow work.

`verifyWebhook` also takes a Fetch `Headers` object and a string body, for Next.js route handlers, Hono or Cloudflare Workers:

```ts
const event = verifyWebhook(await request.text(), request.headers, secret);
```
