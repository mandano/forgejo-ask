import assert from "node:assert";
import { describe, it } from "node:test";
import type ListedThreadDto from "../../src/threads/ListedThreadDto";
import type ThreadScopeDto from "../../src/threads/ThreadScopeDto";
import type OpenThreadRowDto from "../../src/ui/OpenThreadRowDto";
import type OpenThreadsViewDto from "../../src/ui/OpenThreadsViewDto";
import CreateThread from "../threads/CreateThread";
import CreateOpenThreadsViewFactory from "./CreateOpenThreadsViewFactory";

describe("OpenThreadsViewFactory", function () {
  const views = new CreateOpenThreadsViewFactory().run();
  const createThread = new CreateThread();
  const pr: ThreadScopeDto = { kind: "pr", owner: "spike", repo: "demo", number: 1 };
  const commit: ThreadScopeDto = { kind: "commit", owner: "spike", repo: "demo", sha: "1a2b3c4d5e6f" };
  const file: ThreadScopeDto = { kind: "file", owner: "spike", repo: "demo", refKind: "branch", ref: "main" };

  function firstRow(view: OpenThreadsViewDto): OpenThreadRowDto {
    const row = view.groups[0]?.rows[0];
    if (row === undefined) {
      assert.fail("the view should have a row");
    }

    return row;
  }

  it("groups threads by page, in the order they come", function () {
    const threads: ListedThreadDto[] = [
      { key: "c", scope: commit, thread: createThread.run() },
      { key: "p1", scope: pr, thread: createThread.run() },
      { key: "p2", scope: pr, thread: createThread.run() },
    ];

    const view = views.create(threads);

    const groups = view.groups.map((group) => [group.title, group.rows.map((row) => row.key)]);
    assert.deepStrictEqual(groups, [
      ["spike/demo · commit 1a2b3c4d5e", ["c"]],
      ["spike/demo · PR #1", ["p1", "p2"]],
    ]);
  });

  it("counts every thread", function () {
    const threads: ListedThreadDto[] = [
      { key: "p1", scope: pr, thread: createThread.run() },
      { key: "p2", scope: pr, thread: createThread.run() },
    ];

    assert.strictEqual(views.create(threads).count, 2);
  });

  it("names a PR line thread as the PR's badge does", function () {
    const view = views.create([{ key: "p", scope: pr, thread: createThread.run() }]);

    assert.strictEqual(firstRow(view).label, "src/Greeter.ts · line 3 (new)");
  });

  it("names a whole commit thread as the commit's badge does", function () {
    const thread = createThread.run({ filePath: undefined, line: undefined });

    const view = views.create([{ key: "c", scope: commit, thread }]);

    assert.strictEqual(firstRow(view).label, "Whole commit");
  });

  it("names a file view line without its side", function () {
    const view = views.create([{ key: "f", scope: file, thread: createThread.run() }]);

    assert.strictEqual(firstRow(view).label, "src/Greeter.ts · line 3");
  });

  it("links a file view thread to its file", function () {
    const view = views.create([{ key: "f", scope: file, thread: createThread.run() }]);

    assert.strictEqual(firstRow(view).url, "/spike/demo/src/branch/main/src/Greeter.ts");
  });

  it("counts the questions of a thread", function () {
    const thread = createThread.run({
      turns: [
        { role: "user", text: "Why?" },
        { role: "assistant", text: "Because." },
        { role: "user", text: "And?" },
        { role: "assistant", text: "That's all." },
      ],
    });

    const view = views.create([{ key: "p", scope: pr, thread }]);

    assert.match(firstRow(view).meta, /^2 questions · last change /);
  });

  it("says question for a single one", function () {
    const view = views.create([{ key: "p", scope: pr, thread: createThread.run() }]);

    assert.match(firstRow(view).meta, /^1 question · /);
  });

  it("has no groups without threads", function () {
    assert.deepStrictEqual(views.create([]), { groups: [], count: 0 });
  });
});
