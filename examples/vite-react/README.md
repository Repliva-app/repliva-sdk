# Repliva + Vite + React

A single-page app with the Repliva chat widget, a button that opens it, the unread count, the last reply, and a language switch.

```bash
cp .env.example .env   # then fill in your widget key
npm install
npm run dev
```

[`src/App.tsx`](src/App.tsx) renders `<ReplivaWidget>` once and reads its state with `useRepliva()` anywhere below. Changing the `lang` prop switches the widget's language without reloading it.

To sign visitors in as your users, compute their `hash` on your server with `signIdentity` from `@repliva/node` and pass `user={{ id, hash, name, email }}`. The identity secret must never be bundled into the app.
