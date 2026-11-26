import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ReplivaWidget, type ReplivaWidgetProps, useRepliva } from "./index";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const queue = () => (window.Repliva?.q ?? []).map((a) => Array.from(a));
const calls = (method: string) => queue().filter(([m]) => m === method);

/** Plays an event from the widget to the live (queued) listeners. */
function emit(event: string, payload?: unknown) {
  act(() => {
    for (const [method, name, listener] of queue())
      if (method === "on" && name === event)
        (listener as (p?: unknown) => void)(payload);
  });
}

let state: ReturnType<typeof useRepliva> | undefined;
function Probe() {
  state = useRepliva();
  return null;
}

let root: Root;
function render(props: ReplivaWidgetProps) {
  act(() =>
    root.render(
      <StrictMode>
        <ReplivaWidget {...props} />
        <Probe />
      </StrictMode>,
    ),
  );
}

beforeEach(() => {
  root = createRoot(document.createElement("div"));
});

afterEach(() => {
  act(() => root.unmount());
  delete window.Repliva;
  document.head.innerHTML = "";
  state = undefined;
});

const user = { id: 42, hash: "abc", name: "Ada" };

describe("<ReplivaWidget>", () => {
  it("loads the widget once with its options", () => {
    render({ widgetKey: "wc_test", user, lang: "fr" });
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(calls("init").at(-1)).toEqual([
      "init",
      { key: "wc_test", baseUrl: "https://repliva.app", user, lang: "fr" },
    ]);
  });

  it("follows the widget's events in useRepliva", () => {
    render({ widgetKey: "wc_test" });
    expect(state).toMatchObject({ ready: false, isOpen: false, unread: 0 });
    emit("ready");
    emit("unread", 3);
    expect(state).toMatchObject({ ready: true, unread: 3 });
    emit("open");
    expect(state?.isOpen).toBe(true);
    emit("close");
    expect(state?.isOpen).toBe(false);
  });

  it("identifies and logs out as the user changes", () => {
    render({ widgetKey: "wc_test" });
    expect(calls("identify")).toHaveLength(0);
    render({ widgetKey: "wc_test", user });
    expect(calls("identify")).toEqual([["identify", user]]);
    render({ widgetKey: "wc_test", user: { ...user } });
    expect(calls("identify")).toHaveLength(1);
    render({ widgetKey: "wc_test" });
    expect(calls("logout")).toHaveLength(1);
  });

  it("sends attribute changes only", () => {
    render({ widgetKey: "wc_test", attributes: { plan: "free" } });
    render({ widgetKey: "wc_test", attributes: { plan: "free" } });
    expect(calls("setAttributes")).toHaveLength(0);
    render({ widgetKey: "wc_test", attributes: { plan: "pro" } });
    expect(calls("setAttributes")).toEqual([
      ["setAttributes", { plan: "pro" }],
    ]);
  });

  it("destroys the widget on unmount and resets the state", () => {
    render({ widgetKey: "wc_test" });
    emit("ready");
    const before = calls("destroy").length;
    act(() => root.unmount());
    expect(calls("destroy")).toHaveLength(before + 1);
    root = createRoot(document.createElement("div"));
    act(() => root.render(<Probe />));
    expect(state?.ready).toBe(false);
  });

  it("exposes the widget's methods", () => {
    render({ widgetKey: "wc_test" });
    state?.open();
    state?.setAttributes({ vip: true });
    expect(calls("open")).toHaveLength(1);
    expect(calls("setAttributes")).toEqual([["setAttributes", { vip: true }]]);
  });
});
