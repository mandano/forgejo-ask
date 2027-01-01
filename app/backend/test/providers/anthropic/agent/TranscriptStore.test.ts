import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import DataPaths from "../../../../src/files/DataPaths";
import NodeFileSystem from "../../../../src/files/NodeFileSystem";
import TranscriptStore from "../../../../src/providers/anthropic/agent/TranscriptStore";
import CreateTempDir from "../../../files/CreateTempDir";
import CreateTranscript from "./CreateTranscript";

describe("TranscriptStore", function () {
  const temp = new CreateTempDir();
  const files = new NodeFileSystem();
  const createTranscript = new CreateTranscript();
  const sessionId = "11111111-1111-4111-8111-111111111111";
  const otherId = "22222222-2222-4222-8222-222222222222";

  afterEach(async function () {
    await temp.remove();
  });

  async function createPaths(): Promise<DataPaths> {
    const dataDir = await temp.run();
    return new DataPaths(dataDir);
  }

  it("finds a transcript in the session's config folder", async function () {
    const paths = await createPaths();
    await createTranscript.run(paths, sessionId);

    assert.strictEqual(await new TranscriptStore(files, paths).exists(sessionId), true);
  });

  it("finds nothing when the session never ran", async function () {
    const paths = await createPaths();

    assert.strictEqual(await new TranscriptStore(files, paths).exists(sessionId), false);
  });

  it("treats an empty transcript as missing", async function () {
    const paths = await createPaths();
    await createTranscript.run(paths, sessionId, "\n");

    assert.strictEqual(await new TranscriptStore(files, paths).exists(sessionId), false);
  });

  it("ignores another session's transcript", async function () {
    const paths = await createPaths();
    await createTranscript.run(paths, sessionId);

    assert.strictEqual(await new TranscriptStore(files, paths).exists(otherId), false);
  });

  it("deletes the whole config folder of the session", async function () {
    const paths = await createPaths();
    await createTranscript.run(paths, sessionId);
    const pluginStore = join(paths.agentConfigDir(sessionId), "plugins", "store", "p.json");
    await files.writeText(pluginStore, "{}");

    await new TranscriptStore(files, paths).remove(sessionId);

    assert.strictEqual(await files.exists(paths.agentConfigDir(sessionId)), false);
  });

  it("keeps another session's config folder", async function () {
    const paths = await createPaths();
    await createTranscript.run(paths, sessionId);

    await new TranscriptStore(files, paths).remove(otherId);

    assert.strictEqual(await files.exists(paths.agentConfigDir(sessionId)), true);
  });
});
