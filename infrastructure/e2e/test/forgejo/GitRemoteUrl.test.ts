import assert from "node:assert";
import { describe, it } from "node:test";
import GitRemoteUrl from "../../src/forgejo/GitRemoteUrl";

describe("GitRemoteUrl", function () {
  const remoteUrl = new GitRemoteUrl();

  it("points at the repository's .git path with the admin's credentials", function () {
    const url = remoteUrl.build("http://127.0.0.1:3100", { name: "e2e", password: "pw" }, "demo");

    assert.strictEqual(url, "http://e2e:pw@127.0.0.1:3100/e2e/demo.git");
  });

  it("escapes a password with characters a URL reserves", function () {
    const url = remoteUrl.build("http://127.0.0.1:3100", { name: "e2e", password: "p@ss/word" }, "demo");

    assert.strictEqual(url, "http://e2e:p%40ss%2Fword@127.0.0.1:3100/e2e/demo.git");
  });
});
