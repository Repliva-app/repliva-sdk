/**
 * Types for the Repliva chat widget (widget.js, contract v2). The widget
 * itself is served by Repliva; these describe the `window.Repliva` global.
 */

/** "bubble" floats a launcher in a corner; "page" fills its container. */
export type ReplivaMode = "bubble" | "page";

/**
 * A signed-in user of your site. `hash` proves the id is genuine: compute it
 * on your server as hex(HMAC-SHA256(identitySecret, String(id))), with the
 * widget's `wis_…` identity secret (see `signIdentity` in `@repliva/node`).
 * Never compute it in the browser — that would expose the secret.
 */
export interface ReplivaUser {
  id: string | number;
  hash: string;
  name?: string;
  email?: string;
  phone?: string;
}

/** Extra details about the visitor, shown to your team and agents. */
export type ReplivaAttributes = Record<
  string,
  string | number | boolean | null | undefined
>;

export interface ReplivaOptions {
  /** The widget key, `wc_…`, from Repliva → Channels → Web chat. */
  key: string;
  /** Where Repliva is served from. Defaults to https://repliva.app. */
  baseUrl?: string;
  /** Interface language, e.g. "en", "fr" or "ar". Defaults to the page's. */
  lang?: string;
  /** Open the chat as soon as it loads. */
  open?: boolean;
  mode?: ReplivaMode;
  /** Hide the floating launcher, e.g. to open the chat from your own button. */
  hideLauncher?: boolean;
  user?: ReplivaUser;
  attributes?: ReplivaAttributes;
}

/** A chat message, as passed to the `message` and `sent` events. */
export interface ReplivaMessage {
  id?: string;
  text: string;
  /** Who wrote it: the visitor, an AI agent or a teammate. */
  author?: "contact" | "ai" | "human" | "system" | (string & {});
  authorName?: string | null;
  createdAt?: string;
  [extra: string]: unknown;
}

export interface ReplivaEventMap {
  /** The widget has loaded and can be controlled. */
  ready: undefined;
  open: undefined;
  close: undefined;
  /** A message arrived from an agent or teammate. */
  message: ReplivaMessage;
  /** The visitor sent a message. */
  sent: ReplivaMessage;
  /** The number of messages the visitor has not seen yet. */
  unread: number;
}

export type ReplivaEvent = keyof ReplivaEventMap;

export type ReplivaListener<E extends ReplivaEvent> = (
  payload: ReplivaEventMap[E],
) => void;

/** The methods of `window.Repliva`. */
export interface ReplivaApi {
  init(options: ReplivaOptions): void;
  destroy(): void;
  open(): void;
  close(): void;
  toggle(): void;
  /** Shows the whole widget after `hide()`. */
  show(): void;
  hide(): void;
  /** Switches the interface language; with no argument, follows the page. */
  setLanguage(lang?: string): void;
  /** Sets the visitor's name for an anonymous visitor. */
  setName(name: string): void;
  identify(user: ReplivaUser): void;
  /** Forgets the signed-in user and starts a fresh anonymous visitor. */
  logout(): void;
  setAttributes(attributes: ReplivaAttributes): void;
  /** Listens to an event; returns a function that stops listening. */
  on<E extends ReplivaEvent>(
    event: E,
    listener: ReplivaListener<E>,
  ): () => void;
}

export type ReplivaMethod = keyof ReplivaApi;

/**
 * `window.Repliva`: before widget.js loads it is a stub that queues calls in
 * `q`; afterwards it exposes the methods directly. Both forms accept
 * `Repliva("method", ...args)`.
 */
export type ReplivaGlobal = ((
  method: ReplivaMethod,
  ...args: unknown[]
) => unknown) &
  Partial<ReplivaApi> & { q?: ArrayLike<unknown>[] };

declare global {
  interface Window {
    Repliva?: ReplivaGlobal;
  }
}
