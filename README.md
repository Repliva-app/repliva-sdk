# Repliva SDKs

Official JavaScript packages for [Repliva](https://repliva.app): AI agents that answer your customers on your website, WhatsApp and Telegram from one inbox.

| Package | What it does | Docs |
| --- | --- | --- |
| [`@repliva/widget`](packages/widget) | Load and control the website chat from any framework (Vue, Svelte, Angular, vanilla) | [Guide](https://repliva.app/en/docs/platforms/javascript) |
| [`@repliva/react`](packages/react) | `<ReplivaWidget />` and `useRepliva()` for React and Next.js | [Guide](https://repliva.app/en/docs/platforms/nextjs) |
| [`@repliva/node`](packages/node) | REST API client, webhook verification, identity signing | [Guide](https://repliva.app/en/docs/api/node-sdk) |
| [`openapi/`](openapi) | OpenAPI 3.1 description of the REST API and webhooks | [Reference](https://repliva.app/en/docs/api/reference) |

Looking for a plugin instead? See [repliva-wordpress](https://github.com/Repliva-app/repliva-wordpress) and [repliva-shopify](https://github.com/Repliva-app/repliva-shopify).

## Quick start

```bash
npm install @repliva/react
```

```tsx
import { ReplivaWidget } from "@repliva/react";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ReplivaWidget widgetKey="wc_YOUR_WIDGET_KEY" />
      </body>
    </html>
  );
}
```

Find your widget key in Repliva under **Channels › Website chat**. To recognise signed-in customers, sign their id on your server with `signIdentity` from `@repliva/node`; see [identity verification](https://repliva.app/en/docs/widget/identity).

## Examples

| Example | Shows |
| --- | --- |
| [`examples/nextjs-app-router`](examples/nextjs-app-router) | The widget in a root layout, with a server-signed user |
| [`examples/vite-react`](examples/vite-react) | React with Vite |
| [`examples/vue`](examples/vue) | Vue 3 with `@repliva/widget` |
| [`examples/express-webhook`](examples/express-webhook) | Receiving and verifying webhooks |

The examples install the published packages from npm.

## Development

```bash
pnpm install
pnpm build
pnpm test
pnpm typecheck
```

Requires Node.js 18 or later and pnpm.

## Documentation

Full documentation: **https://repliva.app/en/docs**

## License

MIT
