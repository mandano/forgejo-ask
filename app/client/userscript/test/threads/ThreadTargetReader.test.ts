import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadTargetReader from "../../src/threads/ThreadTargetReader";
import CreateThread from "./CreateThread";

describe("ThreadTargetReader", function () {
  const reader = new ThreadTargetReader();
  const createThread = new CreateThread();

  it("reads a line thread's target", function () {
    const thread = createThread.run();

    assert.deepStrictEqual(reader.read(thread), { filePath: "src/Greeter.ts", line: { side: "right", number: 3 } });
  });

  it("reads a file thread's target without a line", function () {
    const thread = createThread.run({ line: undefined });

    assert.deepStrictEqual(reader.read(thread), { filePath: "src/Greeter.ts" });
  });

  it("reads a whole page thread's target as empty", function () {
    const thread = createThread.run({ filePath: undefined, line: undefined });

    assert.deepStrictEqual(reader.read(thread), {});
  });

  it("marks an orphaned thread's target", function () {
    const thread = createThread.run({ orphaned: true });

    assert.deepStrictEqual(reader.read(thread), { filePath: "src/Greeter.ts", line: { side: "right", number: 3 }, orphaned: true });
  });
});
