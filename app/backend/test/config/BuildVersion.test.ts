import assert from "node:assert";
import { describe, it } from "node:test";
import BuildVersion from "../../src/config/BuildVersion";

describe("BuildVersion", function () {
  it("names the version the image was built with", function () {
    const version = new BuildVersion({ FORGEJO_ASK_VERSION: "0.1.2.3+dirty" });

    const text = version.describe();

    assert.strictEqual(text, "version 0.1.2.3+dirty");
  });

  it("says the version is unknown without the variable", function () {
    const version = new BuildVersion({});

    const text = version.describe();

    assert.strictEqual(text, "version unknown (not a container build)");
  });

  it("treats a blank variable as unknown", function () {
    const version = new BuildVersion({ FORGEJO_ASK_VERSION: "  " });

    const text = version.describe();

    assert.strictEqual(text, "version unknown (not a container build)");
  });
});
