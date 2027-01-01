import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePrContext from "../request/CreatePrContext";
import DiffContextSource from "../request/DiffContextSource";
import CreatePushedDiff from "../diff/CreatePushedDiff";
import CreateLineContent from "./CreateLineContent";
import CreateThread from "./CreateThread";
import CreateThreadLocator from "./CreateThreadLocator";

describe("ThreadLocator", function () {
  const original = new CreateThreadLocator().run(new DiffContextSource(new CreatePrContext().run()));
  const pushedDiff = new CreatePushedDiff().run();
  const pushed = new CreateThreadLocator().run(new DiffContextSource(new CreatePrContext().run(pushedDiff)));
  const content = new CreateLineContent().run();

  it("keeps a line that didn't change", async function () {
    const thread = new CreateThread().run({ content });

    const target = await original.locate(thread);

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "right", number: 3 } });
  });

  it("follows a line that moved", async function () {
    const thread = new CreateThread().run({ content });

    const target = await pushed.locate(thread);

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "right", number: 4 } });
  });

  it("orphans a thread whose line is gone, keeping its old line", async function () {
    const line = { side: "right" as const, number: 11 };
    const thread = new CreateThread().run({ line, content: new CreateLineContent().run(11) });

    const target = await pushed.locate(thread);

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line, orphaned: true });
  });

  it("orphans a thread whose file is gone", async function () {
    const line = { side: "right" as const, number: 1 };
    const thread = new CreateThread().run({ filePath: "src/config.json", line, content: { text: '{"greeting": "hi"}', before: [], after: [] } });

    const target = await pushed.locate(thread);

    assert.deepStrictEqual(target, { filePath: "src/config.json", line, orphaned: true });
  });

  it("brings an orphan back to its line", async function () {
    const thread = new CreateThread().run({ content, orphaned: true });

    const target = await pushed.locate(thread);

    assert.deepStrictEqual(target, { filePath: "src/Greeter.ts", line: { side: "right", number: 4 } });
  });

  it("can't check a thread stored without content", async function () {
    const thread = new CreateThread().run();

    assert.strictEqual(await pushed.locate(thread), undefined);
  });

  it("can't check a file thread", async function () {
    const thread = new CreateThread().run({ line: undefined });

    assert.strictEqual(await pushed.locate(thread), undefined);
  });

  it("rejects when the lines can't be loaded", async function () {
    const failing = new CreateThreadLocator().run(new DiffContextSource(undefined));
    const thread = new CreateThread().run({ content });

    await assert.rejects(failing.locate(thread));
  });
});
