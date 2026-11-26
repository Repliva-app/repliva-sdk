import type { ReplivaApi } from "@repliva/widget";

/** What the widget is doing, kept in step with its events. */
export interface ReplivaState {
  /** The widget has loaded and can be controlled. */
  ready: boolean;
  isOpen: boolean;
  /** Messages the visitor has not seen yet. */
  unread: number;
}

const initial: ReplivaState = { ready: false, isOpen: false, unread: 0 };
let state = initial;
const listeners = new Set<() => void>();

function update(next: Partial<ReplivaState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export const getState = () => state;
export const getServerState = () => initial;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Follows the widget's events; returns a function that stops and resets. */
export function bindStore(api: ReplivaApi) {
  const offs = [
    api.on("ready", () => update({ ready: true })),
    api.on("open", () => update({ isOpen: true })),
    api.on("close", () => update({ isOpen: false })),
    api.on("unread", (count) => update({ unread: Number(count) || 0 })),
  ];
  return () => {
    for (const off of offs) off();
    update(initial);
  };
}
