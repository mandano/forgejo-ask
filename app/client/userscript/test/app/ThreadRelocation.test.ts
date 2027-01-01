import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePrContext from "../request/CreatePrContext";
import DiffContextSource from "../request/DiffContextSource";
import CreatePushedDiff from "../diff/CreatePushedDiff";
import WebStorage from "../storage/WebStorage";
import CreateLineContent from "../threads/CreateLineContent";
import CreateThread from "../threads/CreateThread";
import CreateThreadRepository from "../threads/CreateThreadRepository";
import ThreadIndicators from "../ui/ThreadIndicators";
import CreateThreadRelocation from "./CreateThreadRelocation";

describe("ThreadRelocation", function () {
  const filePath = "src/Greeter.ts";
  const line3 = { side: "right" as const, number: 3 };
  const line4 = { side: "right" as const, number: 4 };
  const line11 = { side: "right" as const, number: 11 };
  const content = new CreateLineContent().run();
  const pushed = new CreatePrContext().run(new CreatePushedDiff().run());

  it("moves a thread to its line's new number", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line4 }]);
  });

  it("stores the new line in the moved thread", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    const moved = repository.find({ filePath, line: line4 });
    if (moved === undefined) {
      assert.fail("thread should be on line 4");
    }
    assert.deepStrictEqual(moved.line, line4);
  });

  it("orphans a thread whose line is gone", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line11 }, new CreateThread().run({ line: line11, content: new CreateLineContent().run(11) }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line11, orphaned: true }]);
  });

  it("brings an orphan back once its line is in the diff", async function () {
    const repository = new CreateThreadRepository().run();
    const orphan = { filePath, line: line3, orphaned: true };
    repository.save(orphan, new CreateThread().run({ content, orphaned: true }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line4 }]);
  });

  it("orphans a thread whose new line has another thread", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content, updatedAt: "2026-12-13T10:00:00.000Z" }));
    repository.save({ filePath, line: line4 }, new CreateThread().run({ line: line4, updatedAt: "2026-12-13T11:00:00.000Z" }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [
      { filePath, line: line3, orphaned: true },
      { filePath, line: line4 },
    ]);
  });

  it("moves a thread onto a line another thread leaves", async function () {
    const repository = new CreateThreadRepository().run();
    const line2 = { side: "right" as const, number: 2 };
    const content2 = { text: "  greet(name: string) {", before: ["export default class Greeter {"], after: ["    // greets"] };
    // Oldest first, so the thread on line 2 is checked while line 3 is still taken.
    repository.save({ filePath, line: line2 }, new CreateThread().run({ line: line2, content: content2, updatedAt: "2026-12-13T10:00:00.000Z" }));
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content, updatedAt: "2026-12-13T11:00:00.000Z" }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [
      { filePath, line: { side: "right", number: 3 } },
      { filePath, line: line4 },
    ]);
  });

  it("leaves a thread without content where it is", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run());

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line3 }]);
  });

  it("doesn't load the diff when no thread can be checked", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run());
    const source = new DiffContextSource(pushed);

    await new CreateThreadRelocation().run(repository, source, new ThreadIndicators()).run();

    assert.strictEqual(source.loads, 0);
  });

  it("leaves every thread alone when the diff can't be loaded", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(undefined), new ThreadIndicators()).run();

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line3 }]);
  });

  it("refreshes the marks and the badge after checking", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content }));
    const indicators = new ThreadIndicators();

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), indicators).run();

    assert.strictEqual(indicators.refreshes, 1);
  });

  it("keeps a single copy of a moved thread in storage", async function () {
    const storage = new WebStorage();
    const repository = new CreateThreadRepository().run(storage);
    repository.save({ filePath, line: line3 }, new CreateThread().run({ content }));

    await new CreateThreadRelocation().run(repository, new DiffContextSource(pushed), new ThreadIndicators()).run();

    assert.strictEqual(storage.length, 1);
  });
});
