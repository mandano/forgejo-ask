import assert from "node:assert";
import { describe, it } from "node:test";
import FileContentLoader from "../../src/request/FileContentLoader";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import TextFileGet from "../forgejo/TextFileGet";
import CreateFileLocation from "./CreateFileLocation";

describe("FileContentLoader", function () {
  const location = new CreateFileLocation().run();

  it("loads the file at the page's commit", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: "a\nb\n" });

    const text = await new FileContentLoader(http, location, 100).load();

    assert.deepStrictEqual([text, http.urls], ["a\nb\n", [CreateFileLocation.RAW_URL]]);
  });

  it("asks for at most the given size", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: "a" });

    await new FileContentLoader(http, location, 100).load();

    assert.deepStrictEqual(http.limits, [100]);
  });

  it("encodes each segment of the path", async function () {
    const url = `/spike/p11/raw/commit/${CreateFileViewPage.SHA}/docs/my%20notes%23.txt`;
    const http = new TextFileGet({ [url]: "notes" });
    const spaced = new CreateFileLocation().run({ path: "docs/my notes#.txt" });

    assert.strictEqual(await new FileContentLoader(http, spaced, 100).load(), "notes");
  });

  it("resolves with nothing for a file that can't be sent", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: false });

    assert.strictEqual(await new FileContentLoader(http, location, 100).load(), undefined);
  });

  it("loads once per page", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: "a" });
    const loader = new FileContentLoader(http, location, 100);

    await loader.load();
    await loader.load();

    assert.strictEqual(http.urls.length, 1);
  });

  it("tries again after a failed load", async function () {
    const http = new TextFileGet({});
    const loader = new FileContentLoader(http, location, 100);

    await assert.rejects(loader.load());
    await assert.rejects(loader.load());

    assert.strictEqual(http.urls.length, 2);
  });
});
