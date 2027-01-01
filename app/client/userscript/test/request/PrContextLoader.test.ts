import assert from "node:assert";
import { describe, it } from "node:test";
import CreateDiff from "../diff/CreateDiff";
import CreateConversationPage from "../forgejo/CreateConversationPage";
import HttpGet from "../forgejo/HttpGet";
import CreatePrContextLoader from "./CreatePrContextLoader";

describe("PrContextLoader", function () {
  const createLoader = new CreatePrContextLoader();
  const diff = new CreateDiff().run();
  const page = new CreateConversationPage().run("Configurable greeting", "Makes it configurable.");
  const bodies = {
    "/spike/demo/pulls/1.diff": diff,
    "/spike/demo/pulls/1": page,
  };

  it("loads the diff, and the title and description into a PR target", async function () {
    const loader = createLoader.run(new HttpGet(bodies));

    const context = await loader.load();

    assert.deepStrictEqual(
      [context.rawDiff, context.files.length, context.target],
      [diff, 2, { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes it configurable." }],
    );
  });

  it("reads the metadata from the conversation page, not the API", async function () {
    const http = new HttpGet(bodies);
    const loader = createLoader.run(http);

    await loader.load();

    assert.deepStrictEqual([...http.urls].sort(), ["/spike/demo/pulls/1", "/spike/demo/pulls/1.diff"]);
  });

  it("loads only once", async function () {
    const http = new HttpGet(bodies);
    const loader = createLoader.run(http);

    await loader.load();
    await loader.load();

    assert.strictEqual(http.urls.length, 2);
  });

  it("works without the conversation page", async function () {
    const loader = createLoader.run(new HttpGet({ "/spike/demo/pulls/1.diff": diff }));

    const context = await loader.load();

    assert.deepStrictEqual([context.files.length, context.target], [2, { kind: "pr", pr: 1, title: "", description: "" }]);
  });

  it("tries again after a failure", async function () {
    const http = new HttpGet({});
    const loader = createLoader.run(http);
    await assert.rejects(loader.load());

    await assert.rejects(loader.load());

    assert.strictEqual(http.urls.length, 4);
  });

  it("uses empty strings for a page without the metadata", async function () {
    const loader = createLoader.run(new HttpGet({ ...bodies, "/spike/demo/pulls/1": "<html><body></body></html>" }));

    const context = await loader.load();

    assert.deepStrictEqual(context.target, { kind: "pr", pr: 1, title: "", description: "" });
  });
});
