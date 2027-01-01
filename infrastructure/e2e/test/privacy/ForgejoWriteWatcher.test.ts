import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoWriteFilter from "../../src/privacy/ForgejoWriteFilter";
import ForgejoWriteWatcher from "../../src/privacy/ForgejoWriteWatcher";
import RequestSource from "./RequestSource";

describe("ForgejoWriteWatcher", function () {
  const filter = new ForgejoWriteFilter("http://127.0.0.1:3100");

  it("collects the page's write requests to Forgejo", function () {
    const page = new RequestSource();
    const watcher = new ForgejoWriteWatcher(filter);
    watcher.watch(page);

    page.send("POST", "http://127.0.0.1:3100/e2e/demo/issues/1/comments");

    assert.deepStrictEqual(watcher.writes, ["POST http://127.0.0.1:3100/e2e/demo/issues/1/comments"]);
  });

  it("ignores the page's other requests", function () {
    const page = new RequestSource();
    const watcher = new ForgejoWriteWatcher(filter);
    watcher.watch(page);

    page.send("GET", "http://127.0.0.1:3100/e2e/demo/pulls/1/files");
    page.send("POST", "http://127.0.0.1:8788/v1/questions");

    assert.deepStrictEqual(watcher.writes, []);
  });
});
