import assert from "node:assert";
import { describe, it } from "node:test";
import CreateDiffLineSource from "./CreateDiffLineSource";
import CreatePrContext from "./CreatePrContext";
import DiffContextSource from "./DiffContextSource";

describe("DiffLineSource", function () {
  const source = new CreateDiffLineSource().run(new DiffContextSource(new CreatePrContext().run()));

  it("reads the lines the diff shows of one side of a file", async function () {
    const lines = await source.lines("src/Greeter.ts", "right");

    if (lines === undefined) {
      assert.fail("the diff has the file");
    }
    assert.deepStrictEqual([...lines.entries()], [[1, "export default class Greeter {"], [2, "  greet(name: string) {"], [3, "    // greets"], [4, "    return 1;"], [11, "new"], [12, "same"]]);
  });

  it("has no file the diff doesn't touch", async function () {
    assert.strictEqual(await source.lines("src/other.ts", "right"), undefined);
  });

  it("rejects when the diff can't be loaded", async function () {
    const failing = new CreateDiffLineSource().run(new DiffContextSource(undefined));

    await assert.rejects(failing.lines("src/Greeter.ts", "right"));
  });
});
