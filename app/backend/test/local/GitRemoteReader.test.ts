import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GitRunner from "../../src/git/GitRunner";
import GitRemoteReader from "../../src/local/GitRemoteReader";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoWithRemotes from "./CreateRepoWithRemotes";

describe("GitRemoteReader", function () {
  const temp = new CreateTempDir();
  const createRepo = new CreateRepoWithRemotes();
  const reader = new GitRemoteReader(new GitRunner(process.env));

  afterEach(async function () {
    await temp.remove();
  });

  it("reads the URL of every remote", async function () {
    const folder = await temp.run();
    await createRepo.run(folder, { origin: "http://localhost:3000/spike/demo.git", fork: "git@localhost:me/demo.git" });

    const urls = await reader.urls(folder);

    assert.deepStrictEqual(urls, ["http://localhost:3000/spike/demo.git", "git@localhost:me/demo.git"]);
  });

  it("reads nothing from a repository without remotes", async function () {
    const folder = await temp.run();
    await createRepo.run(folder);

    assert.deepStrictEqual(await reader.urls(folder), []);
  });

  it("reads nothing from a folder that is no repository", async function () {
    const folder = await temp.run();

    assert.deepStrictEqual(await reader.urls(folder), []);
  });
});
