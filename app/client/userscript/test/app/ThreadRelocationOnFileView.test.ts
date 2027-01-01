import assert from "node:assert";
import { describe, it } from "node:test";
import CreateFileLineSource from "../request/CreateFileLineSource";
import CreateFileLocation from "../request/CreateFileLocation";
import WebStorage from "../storage/WebStorage";
import CreateThread from "../threads/CreateThread";
import CreateThreadRepository from "../threads/CreateThreadRepository";
import ThreadIndicators from "../ui/ThreadIndicators";
import CreateThreadContentCapture from "./CreateThreadContentCapture";
import CreateThreadRelocation from "./CreateThreadRelocation";

describe("ThreadRelocation on a file view", function () {
  const filePath = "src/lib/math.ts";
  const view = new CreateFileLocation().run();
  const original = "export default class MathHelpers {\n  public add(a: number, b: number): number {\n    return a + b;\n  }\n}\n";
  /** The branch moved: a header comment pushed every line down by two. */
  const moved = `// Small math helpers.\n\n${original}`;
  /** The branch moved again: `add` is gone. */
  const removed = "export default class MathHelpers {\n}\n";
  const line3 = { side: "right" as const, number: 3 };
  const line5 = { side: "right" as const, number: 5 };

  /** A thread on `return a + b;` (line 3), with its content captured from the original file. */
  async function threadOnReturn(storage: WebStorage): Promise<void> {
    const repository = new CreateThreadRepository().run(storage, undefined, view);
    repository.save({ filePath, line: line3 }, new CreateThread().run({ filePath, line: line3 }));
    await new CreateThreadContentCapture().runOn(repository, new CreateFileLineSource().run(original)).capture({ filePath, line: line3 });
  }

  async function reload(storage: WebStorage, text: string | false | undefined): Promise<ReturnType<CreateThreadRepository["run"]>> {
    const repository = new CreateThreadRepository().run(storage, undefined, view);
    await new CreateThreadRelocation().runOn(repository, new CreateFileLineSource().run(text), new ThreadIndicators()).run();
    return repository;
  }

  it("captures the line's text and its neighbours from the file", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);

    const stored = new CreateThreadRepository().run(storage, undefined, view).find({ filePath, line: line3 });

    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.deepStrictEqual(stored.content, {
      text: "    return a + b;",
      before: ["  public add(a: number, b: number): number {", "export default class MathHelpers {"],
      after: ["  }", "}"],
    });
  });

  it("follows the line after the branch moved", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);

    const repository = await reload(storage, moved);

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line5 }]);
  });

  it("orphans the thread when the line is gone", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);

    const repository = await reload(storage, removed);

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line3, orphaned: true }]);
  });

  it("brings the orphan back when the line returns", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);
    await reload(storage, removed);

    const repository = await reload(storage, moved);

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line5 }]);
  });

  it("leaves the thread where it is when the file can't be loaded", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);

    const repository = await reload(storage, undefined);

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line3 }]);
  });

  it("leaves the thread where it is when the file grew too large to send", async function () {
    const storage = new WebStorage();
    await threadOnReturn(storage);

    const repository = await reload(storage, false);

    assert.deepStrictEqual(repository.targets(), [{ filePath, line: line3 }]);
  });
});
