import type {
  ReplivaApi,
  ReplivaEvent,
  ReplivaGlobal,
  ReplivaListener,
  ReplivaMethod,
  ReplivaOptions,
} from "./types";

export type * from "./types";

export const DEFAULT_BASE_URL = "https://repliva.app";

const SCRIPT_MARKER = "data-repliva-widget";

const inBrowser = () =>
  typeof window !== "undefined" && typeof document !== "undefined";

/**
 * Installs the `window.Repliva` queue stub, so calls made before widget.js
 * has loaded are kept and replayed once it has. Safe to call many times.
 * Returns undefined outside a browser.
 */
export function installReplivaStub(): ReplivaGlobal | undefined {
  if (!inBrowser()) return undefined;
  if (!window.Repliva) {
    const stub = ((...args: unknown[]) => {
      stub.q = stub.q ?? [];
      stub.q.push(args);
    }) as ReplivaGlobal;
    window.Repliva = stub;
  }
  return window.Repliva;
}

/** Calls a widget method, directly once loaded or through the queue before. */
function call(method: ReplivaMethod, ...args: unknown[]): unknown {
  const global = installReplivaStub();
  if (!global) return undefined;
  const direct = global[method];
  if (typeof direct === "function")
    return (direct as (...a: unknown[]) => unknown).apply(global, args);
  return global(method, ...args);
}

const api: ReplivaApi = {
  init: (options) => void call("init", options),
  destroy: () => void call("destroy"),
  open: () => void call("open"),
  close: () => void call("close"),
  toggle: () => void call("toggle"),
  show: () => void call("show"),
  hide: () => void call("hide"),
  setLanguage: (lang) => void call("setLanguage", lang),
  setName: (name) => void call("setName", name),
  identify: (user) => void call("identify", user),
  logout: () => void call("logout"),
  setAttributes: (attributes) => void call("setAttributes", attributes),
  on<E extends ReplivaEvent>(event: E, listener: ReplivaListener<E>) {
    // A listener registered through the queue cannot be removed by the widget
    // itself, so it is silenced here instead.
    let active = true;
    const wrapped: ReplivaListener<E> = (payload) => {
      if (active) listener(payload);
    };
    const off = call("on", event, wrapped);
    return () => {
      active = false;
      if (typeof off === "function") off();
    };
  },
};

/**
 * The widget's methods, safe to call at any time: before the widget has
 * loaded calls are queued, and on the server they do nothing.
 */
export function getRepliva(): ReplivaApi {
  return api;
}

function injectScript(src: string, onError: (error: Error) => void) {
  const existing = Array.from(
    document.querySelectorAll<HTMLScriptElement>("script[src]"),
  ).find((s) => s.hasAttribute(SCRIPT_MARKER) || s.src === src);
  const script = existing ?? document.createElement("script");
  script.addEventListener("error", () => {
    // Removed so a later call can try again.
    script.remove();
    onError(new Error(`Repliva: could not load ${src}`));
  });
  if (existing) return;
  script.src = src;
  script.async = true;
  script.setAttribute(SCRIPT_MARKER, "");
  (document.head ?? document.body).appendChild(script);
}

/**
 * Loads the Repliva chat widget and starts it with these options. widget.js
 * is added to the page once, however many times this is called. Resolves
 * with the widget's methods when it is ready; on the server it resolves at
 * once with methods that do nothing.
 */
export function loadRepliva(options: ReplivaOptions): Promise<ReplivaApi> {
  if (!inBrowser()) return Promise.resolve(api);
  if (!options?.key)
    return Promise.reject(new Error("Repliva: `key` is required."));
  installReplivaStub();
  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  return new Promise<ReplivaApi>((resolve, reject) => {
    // A widget that is already ready (e.g. booted by an embed tag) calls the
    // listener synchronously, inside on(), before `off` is assigned.
    let settled = false;
    let off: (() => void) | undefined;
    const settle = (done: () => void) => {
      if (settled) return;
      settled = true;
      off?.();
      done();
    };
    off = api.on("ready", () => settle(() => resolve(api)));
    if (settled) off();
    injectScript(`${baseUrl}/widget.js`, (error) =>
      settle(() => reject(error)),
    );
    api.init({ ...options, baseUrl });
  });
}
