# Repliva + Vue

A Vue 3 + Vite app using the framework-free [`@repliva/widget`](../../packages/widget) package.

```bash
cp .env.example .env   # then fill in your widget key
npm install
npm run dev
```

[`src/repliva.ts`](src/repliva.ts) has a small composable, `startRepliva()`: it calls `loadRepliva()` when the component mounts, follows the widget's `ready`, `open`, `close` and `unread` events with `repliva.on()`, and calls `destroy()` on unmount. [`src/App.vue`](src/App.vue) uses it to show the unread count and toggle the chat. The same pattern works for Svelte, Angular or plain TypeScript.

With Nuxt, call it from a client-only component (`.client.vue`); `loadRepliva` is also a safe no-op during server rendering.
