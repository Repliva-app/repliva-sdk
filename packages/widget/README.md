# @repliva/widget

Add the [Repliva](https://repliva.app) AI chat widget to any JavaScript app — Vue, Svelte, Angular, plain TypeScript — and control it from code.

```bash
npm install @repliva/widget
```

```ts
import { loadRepliva } from "@repliva/widget";

const repliva = await loadRepliva({ key: "wc_your_widget_key" });

repliva.on("unread", (count) => console.log(`${count} unread`));
document.querySelector("#help")?.addEventListener("click", () => repliva.open());
```

`loadRepliva` adds `widget.js` to the page once, starts the widget with your options, and resolves when it is ready. Calls made before then are queued. On the server (SSR) it resolves at once with methods that do nothing, so it is safe to import anywhere.

Using React? See [`@repliva/react`](https://www.npmjs.com/package/@repliva/react).

## Options

| Option | Type | |
| --- | --- | --- |
| `key` | `string` | The widget key (`wc_…`) from Repliva → Channels → Web chat. Required. |
| `baseUrl` | `string` | Where Repliva is served from. Default `https://repliva.app`. |
| `lang` | `string` | Interface language, e.g. `"fr"`. Defaults to the page's. |
| `open` | `boolean` | Open the chat as soon as it loads. |
| `mode` | `"bubble" \| "page"` | A floating bubble (default) or a full-page chat. |
| `hideLauncher` | `boolean` | Hide the launcher, to open the chat from your own button. |
| `user` | `{ id, hash, name?, email?, phone? }` | The signed-in user (see below). |
| `attributes` | `object` | Extra details about the visitor, shown to your team. |

## Methods and events

`init(options)`, `destroy()`, `open()`, `close()`, `toggle()`, `show()`, `hide()`, `setLanguage(lang?)`, `setName(name)`, `identify(user)`, `logout()`, `setAttributes(obj)`, and `on(event, listener)`, which returns a function that stops listening.

Events: `ready`, `open`, `close`, `message` (a reply arrived), `sent` (the visitor sent a message) and `unread` (with the unread count).

`getRepliva()` returns the same methods without loading anything, for code that runs after `loadRepliva` was called elsewhere.

## Signed-in users

Pass `user` so conversations follow the user across devices. Its `hash` proves the id is genuine and must be computed **on your server** with the widget's identity secret (`wis_…`, never sent to the browser):

```ts
import { signIdentity } from "@repliva/node";

const hash = signIdentity(user.id, process.env.REPLIVA_IDENTITY_SECRET);
// hex(HMAC-SHA256(secret, String(user.id)))
```

Call `logout()` when the user signs out.

## License

MIT
