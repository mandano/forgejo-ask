import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import type AskServer from "../../src/http/AskServer";
import Answerer from "../ask/Answerer";
import RepoCacheClearer from "../cache/RepoCacheClearer";
import LocalRepoFinder from "../local/LocalRepoFinder";
import Logger from "../logging/Logger";
import SessionCleaner from "../sessions/SessionCleaner";
import SessionCheck from "../sessions/SessionCheck";
import CreateAskServer from "./CreateAskServer";

describe("RepoCacheEndpoint", function () {
  const createServer = new CreateAskServer();
  let server: AskServer | undefined;

  afterEach(async function () {
    await server?.close();
    server = undefined;
  });

  async function start(clearer: RepoCacheClearer, logger = new Logger()): Promise<string> {
    server = createServer.run(new Answerer([]), logger, new SessionCleaner(), new LocalRepoFinder(), new SessionCheck(), clearer);
    const port = await server.listen(0, "127.0.0.1");
    return `http://127.0.0.1:${port}`;
  }

  function headers(secret = CreateAskServer.SECRET): Record<string, string> {
    return { "x-forgejo-ask-secret": secret };
  }

  it("clears the repository named in the path", async function () {
    const clearer = new RepoCacheClearer();
    const base = await start(clearer);

    const response = await fetch(`${base}/v1/repos/spike/demo/cache`, { method: "DELETE", headers: headers() });
    await response.text();

    assert.deepStrictEqual(clearer.cleared, ["http://localhost:3000/spike/demo"]);
  });

  it("answers what was deleted and what is still in use", async function () {
    const base = await start(new RepoCacheClearer({ deleted: 0, inUse: 1 }));

    const response = await fetch(`${base}/v1/repos/spike/demo/cache`, { method: "DELETE", headers: headers() });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [200, { deleted: 0, inUse: 1 }]);
  });

  it("answers 400 for an invalid repository", async function () {
    const clearer = new RepoCacheClearer();
    const base = await start(clearer);

    const response = await fetch(`${base}/v1/repos/spike/-x/cache`, { method: "DELETE", headers: headers() });
    await response.text();

    assert.deepStrictEqual([response.status, clearer.cleared], [400, []]);
  });

  it("requires the secret", async function () {
    const clearer = new RepoCacheClearer();
    const base = await start(clearer);

    const response = await fetch(`${base}/v1/repos/spike/demo/cache`, { method: "DELETE", headers: headers("wrong") });
    await response.text();

    assert.deepStrictEqual([response.status, clearer.cleared], [401, []]);
  });

  it("answers 500 when clearing failed", async function () {
    const base = await start(new RepoCacheClearer(undefined, new Error("disk")));

    const response = await fetch(`${base}/v1/repos/spike/demo/cache`, { method: "DELETE", headers: headers() });
    await response.text();

    assert.strictEqual(response.status, 500);
  });

  it("logs no repository name", async function () {
    const logger = new Logger();
    const base = await start(new RepoCacheClearer(), logger);

    const response = await fetch(`${base}/v1/repos/spike/demo/cache`, { method: "DELETE", headers: headers() });
    await response.text();

    const lines = [...logger.infos, ...logger.errors].join("\n");
    assert.doesNotMatch(lines, /spike|demo/);
  });
});
