import { getRepliva, type ReplivaApi } from "@repliva/widget";
import { useSyncExternalStore } from "react";
import {
  getServerState,
  getState,
  type ReplivaState,
  subscribe,
} from "./store";

export interface UseRepliva extends ReplivaState {
  open: ReplivaApi["open"];
  close: ReplivaApi["close"];
  toggle: ReplivaApi["toggle"];
  show: ReplivaApi["show"];
  hide: ReplivaApi["hide"];
  identify: ReplivaApi["identify"];
  logout: ReplivaApi["logout"];
  setAttributes: ReplivaApi["setAttributes"];
  setLanguage: ReplivaApi["setLanguage"];
  setName: ReplivaApi["setName"];
  on: ReplivaApi["on"];
}

const api = getRepliva();
const actions = {
  open: api.open,
  close: api.close,
  toggle: api.toggle,
  show: api.show,
  hide: api.hide,
  identify: api.identify,
  logout: api.logout,
  setAttributes: api.setAttributes,
  setLanguage: api.setLanguage,
  setName: api.setName,
  on: api.on,
};

const cache = new WeakMap<ReplivaState, UseRepliva>();

/**
 * The widget's state (`ready`, `isOpen`, `unread`) and methods, from any
 * client component. `<ReplivaWidget>` must be rendered somewhere on the page;
 * calls made before the widget is ready are queued.
 */
export function useRepliva(): UseRepliva {
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  let value = cache.get(state);
  if (!value) {
    value = { ...state, ...actions };
    cache.set(state, value);
  }
  return value;
}
