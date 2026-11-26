import { afterEach, describe, expect, it, vi } from "vitest";
import { getRepliva, installReplivaStub, loadRepliva } from "./index";

const scripts = () =>
  Array.from(document.querySelectorAll<HTMLScriptElement>("script"));

/** The queued calls, as [method, ...args]. */
const queue = () => (window.Repliva?.q ?? []).map((a) => Array.from(a));

/** Plays what widget.js does on load: fire the queued `on("ready")` listeners. */
function fireReady() {
  for (const [method, event, listener] of queue())
    if (method === "on" && event === "ready")
      (listener as (p?: unknown) => void)();
}

afterEach(() => {
  delete window.Repliva;
  document.head.innerHTML = "";
});

describe("queue stub", () => {
  it("queues calls made before widget.js loads", () => {
    installReplivaStub();
    getRepliva().open();
    getRepliva().setAttributes({ plan: "pro" });
    expect(queue()).toEqual([["open"], ["setAttributes", { plan: "pro" }]]);
  });

  it("keeps an existing global instead of replacing it", () => {
    const real = Object.assign(() => {}, { open: vi.fn() });
    window.Repliva = real as unknown as typeof window.Repliva;
    installReplivaStub();
    getRepliva().open();
    expect(window.Repliva).toBe(real);
    expect(real.open).toHaveBeenCalledOnce();
  });

  it("silences a queued listener once its off() is called", () => {
    const listener = vi.fn();
    const off = getRepliva().on("unread", listener);
    const queued = queue().find(([m]) => m === "on")?.[2] as (
      n: number,
    ) => void;
    queued(1);
    off();
    queued(2);
    expect(listener).toHaveBeenCalledExactlyOnceWith(1);
  });
});

describe("loadRepliva", () => {
  it("injects widget.js once and queues init", async () => {
    const first = loadRepliva({ key: "wc_test" });
    const second = loadRepliva({
      key: "wc_test",
      baseUrl: "https://repliva.app/",
    });
    const widgetScripts = scripts().filter((s) => s.src.endsWith("/widget.js"));
    expect(widgetScripts).toHaveLength(1);
    expect(widgetScripts[0]?.src).toBe("https://repliva.app/widget.js");
    expect(widgetScripts[0]?.async).toBe(true);
    expect(queue().filter(([m]) => m === "init")).toEqual([
      ["init", { key: "wc_test", baseUrl: "https://repliva.app" }],
      ["init", { key: "wc_test", baseUrl: "https://repliva.app" }],
    ]);
    fireReady();
    await expect(first).resolves.toBe(getRepliva());
    await expect(second).resolves.toBe(getRepliva());
  });

  it("resolves when the live widget is already ready, and still inits it", async () => {
    // v2 calls a late on("ready") listener synchronously, inside on().
    const real = Object.assign(() => {}, {
      on: vi.fn((event: string, listener: () => void) => {
        if (event === "ready") listener();
        return () => {};
      }),
      init: vi.fn(),
    });
    window.Repliva = real as unknown as typeof window.Repliva;
    await expect(loadRepliva({ key: "wc_test" })).resolves.toBe(getRepliva());
    expect(real.init).toHaveBeenCalledExactlyOnceWith({
      key: "wc_test",
      baseUrl: "https://repliva.app",
    });
  });

  it("uses a custom base URL", () => {
    void loadRepliva({ key: "wc_test", baseUrl: "http://localhost:3000" });
    expect(scripts()[0]?.src).toBe("http://localhost:3000/widget.js");
  });

  it("rejects without a key", async () => {
    await expect(loadRepliva({ key: "" })).rejects.toThrow("key");
  });

  it("rejects, and allows a retry, when widget.js fails to load", async () => {
    const pending = loadRepliva({ key: "wc_test" });
    scripts()[0]?.dispatchEvent(new Event("error"));
    await expect(pending).rejects.toThrow("could not load");
    expect(scripts()).toHaveLength(0);
    void loadRepliva({ key: "wc_test" });
    expect(scripts()).toHaveLength(1);
  });
});
