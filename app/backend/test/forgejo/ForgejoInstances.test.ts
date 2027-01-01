import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoInstances from "../../src/forgejo/ForgejoInstances";

describe("ForgejoInstances", function () {
  const own = { origin: "http://localhost:301", url: "http://localhost:301/git" };
  const longer = { origin: "http://localhost:3000", url: "http://localhost:3000" };
  const instances = new ForgejoInstances([own, longer]);

  it("refuses an empty list", function () {
    assert.throws(function () {
      new ForgejoInstances([]);
    }, /at least one/);
  });

  it("gives the same repository name another key on each instance", function () {
    const first = instances.keyOf(own.origin, "spike/demo");
    const second = instances.keyOf(longer.origin, "spike/demo");

    assert.notStrictEqual(first, second);
  });

  it("puts a plain name on the first instance", function () {
    assert.strictEqual(instances.qualify("spike/demo"), "http://localhost:301/spike/demo");
  });

  it("keeps a key", function () {
    assert.strictEqual(instances.qualify("http://localhost:3000/spike/demo"), "http://localhost:3000/spike/demo");
  });

  it("finds the instance of a key whose origin starts like another one", function () {
    assert.strictEqual(instances.instanceOf("http://localhost:3000/spike/demo"), longer);
  });

  it("reads the name from a key", function () {
    assert.strictEqual(instances.nameOf("http://localhost:3000/spike/demo"), "spike/demo");
  });

  it("clones from the instance's own URL", function () {
    assert.strictEqual(instances.cloneUrl("http://localhost:301/spike/demo"), "http://localhost:301/git/spike/demo.git");
  });

  it("refuses the key of an instance that isn't listed", function () {
    assert.throws(function () {
      instances.cloneUrl("https://codeberg.org/spike/demo");
    }, /FORGEJO_ASK_ALLOWED_ORIGIN/);
  });
});
