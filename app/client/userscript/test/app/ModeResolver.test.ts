import assert from "node:assert";
import { describe, it } from "node:test";
import ModeResolver from "../../src/app/ModeResolver";
import CreateCapabilities from "./CreateCapabilities";

describe("ModeResolver", function () {
  const resolver = new ModeResolver();
  const backend = new CreateCapabilities().run();
  const diffOnly = new CreateCapabilities().run({ modes: ["diff"], defaultMode: "diff" });

  it("keeps the thread's mode over every setting", function () {
    assert.strictEqual(resolver.resolve("diff", "checkout", "checkout", backend), "diff");
  });

  it("keeps the thread's mode even when the backend no longer allows it", function () {
    assert.strictEqual(resolver.resolve("checkout", undefined, undefined, diffOnly), "checkout");
  });

  it("uses the repository's mode before the global one", function () {
    assert.strictEqual(resolver.resolve(undefined, "diff", "checkout", backend), "diff");
  });

  it("uses the global mode without a repository mode", function () {
    assert.strictEqual(resolver.resolve(undefined, undefined, "diff", backend), "diff");
  });

  it("skips a setting the backend doesn't allow", function () {
    assert.strictEqual(resolver.resolve(undefined, "checkout", "diff", diffOnly), "diff");
  });

  it("falls back to the backend's default", function () {
    assert.strictEqual(resolver.resolve(undefined, undefined, undefined, backend), "checkout");
  });

  it("uses a setting while the backend is unknown", function () {
    assert.strictEqual(resolver.resolve(undefined, "checkout", undefined, undefined), "checkout");
  });

  it("decides nothing while the backend is unknown and nothing is set", function () {
    assert.strictEqual(resolver.resolve(undefined, undefined, undefined, undefined), undefined);
  });

  it("names a setting as chosen", function () {
    assert.strictEqual(resolver.chosen(undefined, undefined, "diff", backend), "diff");
  });

  it("names nothing as chosen when the backend's default applies", function () {
    assert.strictEqual(resolver.chosen(undefined, undefined, undefined, backend), undefined);
  });

  it("names nothing as chosen when every setting is off on the backend", function () {
    assert.strictEqual(resolver.chosen(undefined, "checkout", undefined, diffOnly), undefined);
  });
});
