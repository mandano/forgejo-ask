import assert from "node:assert";
import { realpath } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import LocalRepoIds from "../../src/local/LocalRepoIds";
import CreateTempDir from "../files/CreateTempDir";
import CreateLocalRepoFinder from "./CreateLocalRepoFinder";
import CreateRepoWithRemotes from "./CreateRepoWithRemotes";

describe("LocalRepoFinder", function () {
  const temp = new CreateTempDir();
  const createRepo = new CreateRepoWithRemotes();
  const createFinder = new CreateLocalRepoFinder();
  const ids = new LocalRepoIds(CreateLocalRepoFinder.SECRET);

  afterEach(async function () {
    await temp.remove();
  });

  it("offers a clone whose remote is the repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "ssh://git@localhost:2222/spike/demo.git" });
    const id = ids.of(await realpath(join(root, "demo")));

    const found = await createFinder.run([root]).find("spike/demo");

    assert.deepStrictEqual(found, [{ id, label: "demo" }]);
  });

  it("offers a clone whose second remote is the repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { github: "https://github.com/me/demo.git", upstream: "http://localhost:3000/spike/demo" });

    const found = await createFinder.run([root]).find("spike/demo");

    assert.strictEqual(found.length, 1);
  });

  it("doesn't offer a clone of another repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "other"), { origin: "http://localhost:3000/spike/other.git" });

    const found = await createFinder.run([root]).find("spike/demo");

    assert.deepStrictEqual(found, []);
  });

  it("doesn't put the path in what it offers", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });

    const found = await createFinder.run([root]).find("spike/demo");

    assert.doesNotMatch(JSON.stringify(found), new RegExp(root));
  });

  it("resolves an offered id to the clone's real path", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });
    const finder = createFinder.run([root]);
    const [offered] = await finder.find("spike/demo");
    if (offered === undefined) {
      assert.fail("the clone should be offered");
    }

    const path = await finder.pathOf("spike/demo", offered.id);

    assert.strictEqual(path, await realpath(join(root, "demo")));
  });

  it("doesn't resolve an id for another repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });
    const id = ids.of(await realpath(join(root, "demo")));

    const path = await createFinder.run([root]).pathOf("spike/other", id);

    assert.strictEqual(path, undefined);
  });

  it("doesn't resolve an id it doesn't know", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });

    const path = await createFinder.run([root]).pathOf("spike/demo", "f".repeat(32));

    assert.strictEqual(path, undefined);
  });

  it("contains a clone of the repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });

    const found = await createFinder.run([root]).contains("spike/demo", await realpath(join(root, "demo")));

    assert.strictEqual(found, true);
  });

  it("doesn't contain a clone of another repository", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });

    const found = await createFinder.run([root]).contains("spike/other", await realpath(join(root, "demo")));

    assert.strictEqual(found, false);
  });

  it("doesn't contain a folder outside the roots", async function () {
    const root = await temp.run();
    const outside = await temp.run();
    await createRepo.run(join(outside, "demo"), { origin: "http://localhost:3000/spike/demo.git" });

    const found = await createFinder.run([root]).contains("spike/demo", await realpath(join(outside, "demo")));

    assert.strictEqual(found, false);
  });

  it("doesn't resolve the id of a clone that was moved away since it was offered", async function () {
    const root = await temp.run();
    await createRepo.run(join(root, "demo"), { origin: "http://localhost:3000/spike/demo.git" });
    const finder = createFinder.run([root]);
    const [offered] = await finder.find("spike/demo");
    if (offered === undefined) {
      assert.fail("the clone should be offered");
    }
    await temp.remove();

    const path = await finder.pathOf("spike/demo", offered.id);

    assert.strictEqual(path, undefined);
  });
});
