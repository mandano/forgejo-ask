import assert from "node:assert";
import { describe, it } from "node:test";
import DiffContextSource from "../request/DiffContextSource";
import CreateLineContent from "../threads/CreateLineContent";
import CreateThread from "../threads/CreateThread";
import CreateThreadRepository from "../threads/CreateThreadRepository";
import CreateThreadContentCapture from "./CreateThreadContentCapture";

describe("ThreadContentCapture", function () {
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 3 } };

  it("stores the line's text and context", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save(target, new CreateThread().run());

    await new CreateThreadContentCapture().run(repository).capture(target);

    const stored = repository.find(target);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.deepStrictEqual(stored.content, new CreateLineContent().run());
  });

  it("keeps content that is already stored", async function () {
    const repository = new CreateThreadRepository().run();
    const content = { text: "earlier", before: [], after: [] };
    repository.save(target, new CreateThread().run({ content }));

    await new CreateThreadContentCapture().run(repository).capture(target);

    const stored = repository.find(target);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.deepStrictEqual(stored.content, content);
  });

  it("stores nothing for a line outside every hunk", async function () {
    const repository = new CreateThreadRepository().run();
    const outside = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 7 } };
    repository.save(outside, new CreateThread().run({ line: outside.line }));

    await new CreateThreadContentCapture().run(repository).capture(outside);

    const stored = repository.find(outside);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.strictEqual(stored.content, undefined);
  });

  it("doesn't bring back a thread resolved in the meantime", async function () {
    const repository = new CreateThreadRepository().run();

    await new CreateThreadContentCapture().run(repository).capture(target);

    assert.strictEqual(repository.hasThread(target), false);
  });

  it("stores nothing for a file thread", async function () {
    const repository = new CreateThreadRepository().run();
    const fileTarget = { filePath: "src/Greeter.ts" };
    repository.save(fileTarget, new CreateThread().run({ line: undefined }));

    await new CreateThreadContentCapture().run(repository).capture(fileTarget);

    const stored = repository.find(fileTarget);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.strictEqual(stored.content, undefined);
  });

  it("stores nothing when the diff can't be loaded", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save(target, new CreateThread().run());

    await new CreateThreadContentCapture().run(repository, new DiffContextSource(undefined)).capture(target);

    const stored = repository.find(target);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.strictEqual(stored.content, undefined);
  });
});
