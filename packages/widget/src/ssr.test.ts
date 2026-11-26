// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getRepliva, installReplivaStub, loadRepliva } from "./index";

describe("on the server", () => {
  it("resolves at once with methods that do nothing", async () => {
    expect(typeof window).toBe("undefined");
    const api = await loadRepliva({ key: "wc_test" });
    expect(api).toBe(getRepliva());
    expect(() => {
      api.open();
      api.identify({ id: 1, hash: "x" });
      api.on("ready", () => {})();
      api.destroy();
    }).not.toThrow();
    expect(installReplivaStub()).toBeUndefined();
  });
});
