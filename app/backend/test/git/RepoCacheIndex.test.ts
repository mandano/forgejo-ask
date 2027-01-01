import assert from "node:assert";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoCacheIndex from "./CreateRepoCacheIndex";

describe("RepoCacheIndex", function () {
  const temp = new CreateTempDir();
  const files = new NodeFileSystem();
  const now = new Date("2026-12-20T10:00:00.000Z");
  const record = { repo: "http://localhost:3000/spike/demo", keep: true, lastUsedAt: "2026-12-01T00:00:00.000Z" };

  afterEach(async function () {
    await temp.remove();
  });

  it("finds a saved record", async function () {
    const index = new CreateRepoCacheIndex().run(await temp.run());
    await index.save(record);

    assert.deepStrictEqual(await index.find("http://localhost:3000/spike/demo"), record);
  });

  it("finds nothing for a repository without a record", async function () {
    const index = new CreateRepoCacheIndex().run(await temp.run());

    assert.strictEqual(await index.find("http://localhost:3000/spike/demo"), undefined);
  });

  it("stamps a repository as used now", async function () {
    const index = new CreateRepoCacheIndex().run(await temp.run(), new Clock(now));

    await index.markUsed("http://localhost:3000/spike/demo", false);

    assert.deepStrictEqual(await index.find("http://localhost:3000/spike/demo"), { repo: "http://localhost:3000/spike/demo", keep: false, lastUsedAt: now.toISOString() });
  });

  it("deletes a record", async function () {
    const dataDir = await temp.run();
    const index = new CreateRepoCacheIndex().run(dataDir);
    await index.save(record);

    await index.remove("http://localhost:3000/spike/demo");

    assert.strictEqual(await files.exists(new DataPaths(dataDir).repoRecordFile("http://localhost:3000/spike/demo")), false);
  });

  it("lists every record", async function () {
    const index = new CreateRepoCacheIndex().run(await temp.run());
    const other = { ...record, repo: "spike/other" };
    await index.save(record);
    await index.save(other);

    const records = await index.all();

    assert.deepStrictEqual(new Set(records), new Set([record, other]));
  });

  it("lists nothing before the first record", async function () {
    const index = new CreateRepoCacheIndex().run(await temp.run());

    assert.deepStrictEqual(await index.all(), []);
  });

  it("skips a broken record", async function () {
    const dataDir = await temp.run();
    const index = new CreateRepoCacheIndex().run(dataDir);
    await index.save(record);
    await writeFile(join(new DataPaths(dataDir).reposDir(), "broken.json"), "{");

    assert.deepStrictEqual(await index.all(), [record]);
  });

  it("ignores a record that names another repository", async function () {
    const dataDir = await temp.run();
    const index = new CreateRepoCacheIndex().run(dataDir);
    const path = new DataPaths(dataDir).repoRecordFile("http://localhost:3000/spike/demo");
    await files.writeText(path, JSON.stringify({ ...record, repo: "spike/other" }));

    assert.strictEqual(await index.find("http://localhost:3000/spike/demo"), undefined);
  });
});
