# Repliva + Next.js (App Router)

Adds the Repliva chat widget to every page from the root layout, signs the visitor in as the current user, and opens the chat from a button.

```bash
cp .env.example .env.local   # then fill in your widget key and identity secret
npm install
npm run dev
```

- [`app/layout.tsx`](app/layout.tsx) renders `<ReplivaWidget>` from `@repliva/react`. The layout is a server component; the widget is a client component, so it works as is.
- The user's `hash` is computed on the server with `signIdentity` from `@repliva/node` and the widget's `wis_…` identity secret, which never reaches the browser. [`lib/session.ts`](lib/session.ts) fakes a logged-in user; replace it with your auth.
- [`app/help-button.tsx`](app/help-button.tsx) uses `useRepliva()` for `ready`, `isOpen`, `unread` and `toggle`.

When the user signs out, render `<ReplivaWidget>` without `user` (or call `logout()` from `useRepliva()`).
