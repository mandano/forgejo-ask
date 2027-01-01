import assert from "node:assert";
import { describe, it } from "node:test";
import CreateDiff from "../diff/CreateDiff";
import HttpGet from "../forgejo/HttpGet";
import CreateCommitContextLoader from "./CreateCommitContextLoader";

describe("CommitContextLoader", function () {
  const createLoader = new CreateCommitContextLoader();
  const diff = new CreateDiff().run();
  const url = `/spike/p11/commit/${CreateCommitContextLoader.SHA}.diff`;

  it("loads the commit's diff by its full sha", async function () {
    const http = new HttpGet({ [url]: diff });
    const loader = createLoader.run(http);

    const context = await loader.load();

    assert.deepStrictEqual([http.urls, context.rawDiff, context.files.length], [[url], diff, 2]);
  });

  it("names the commit with its message as the target", async function () {
    const loader = createLoader.run(new HttpGet({ [url]: diff }));

    const context = await loader.load();

    assert.deepStrictEqual(context.target, {
      kind: "commit",
      sha: CreateCommitContextLoader.SHA,
      title: "Refactor math helpers",
      message: "Split add and clamp.",
    });
  });

  it("cuts off a root commit's header", async function () {
    const loader = createLoader.run(new HttpGet({ [url]: `commit ${CreateCommitContextLoader.SHA}\nAuthor: spike\n\n    Initial\n\n${diff}` }));

    const context = await loader.load();

    assert.strictEqual(context.rawDiff, diff);
  });

  it("loads only once", async function () {
    const http = new HttpGet({ [url]: diff });
    const loader = createLoader.run(http);

    await loader.load();
    await loader.load();

    assert.strictEqual(http.urls.length, 1);
  });

  it("tries again after a failure", async function () {
    const http = new HttpGet({});
    const loader = createLoader.run(http);
    await assert.rejects(loader.load());

    await assert.rejects(loader.load());

    assert.strictEqual(http.urls.length, 2);
  });
});
