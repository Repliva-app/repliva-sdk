# @repliva/react

The [Repliva](https://repliva.app) AI chat widget for React, including the Next.js App Router.

```bash
npm install @repliva/react
```

Render `<ReplivaWidget>` once, for example in your root layout:

```tsx
// app/layout.tsx (a server component is fine)
import { ReplivaWidget } from "@repliva/react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ReplivaWidget widgetKey="wc_your_widget_key" />
      </body>
    </html>
  );
}
```

Then control it from any client component:

```tsx
"use client";
import { useRepliva } from "@repliva/react";

export function HelpButton() {
  const { ready, isOpen, unread, toggle } = useRepliva();
  return (
    <button type="button" onClick={toggle} disabled={!ready}>
      {isOpen ? "Close chat" : `Chat with us (${unread})`}
    </button>
  );
}
```

## Props

`widgetKey` (required), `baseUrl`, `lang`, `open`, `mode` (`"bubble"` or `"page"`), `hideLauncher`, `user` and `attributes`. See [`@repliva/widget`](https://www.npmjs.com/package/@repliva/widget) for what each does.

- Changing `user` signs the visitor in (`identify`) or out (`logout`).
- Changes to `attributes`, `lang` and `open` are applied without reloading.
- Changing `widgetKey`, `baseUrl`, `mode` or `hideLauncher` restarts the widget.
- Unmounting removes it (`destroy`).

## useRepliva()

Returns `ready`, `isOpen` and `unread`, kept in step with the widget's events, and the methods `open`, `close`, `toggle`, `show`, `hide`, `identify`, `logout`, `setAttributes`, `setLanguage`, `setName` and `on(event, listener)`. Calls made before the widget is ready are queued.

## Signed-in users

Compute the user's `hash` on the server with the widget's identity secret, never in the browser:

```tsx
import { signIdentity } from "@repliva/node";

const user = await getCurrentUser();
<ReplivaWidget
  widgetKey="wc_your_widget_key"
  user={{ id: user.id, name: user.name, email: user.email, hash: signIdentity(user.id, process.env.REPLIVA_IDENTITY_SECRET!) }}
/>;
```

## License

MIT
