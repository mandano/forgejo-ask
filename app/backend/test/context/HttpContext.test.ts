import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import CacheContext from "../../src/context/CacheContext";
import DataContext from "../../src/context/DataContext";
import HttpContext from "../../src/context/HttpContext";
import ModesContext from "../../src/context/ModesContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";
import CreateAppRuntime from "./CreateAppRuntime";

describe("HttpContext", function () {
  const config = new CreateBackendConfig().run({ modes: ["diff"], defaultMode: "diff" });
  const runtime = new CreateAppRuntime().run();
  let started: HttpContext | undefined;

  afterEach(async function () {
    await started?.server.close();
    started = undefined;
  });

  it("builds the server once", function () {
    const data = new DataContext(config, runtime);
    const modes = new ModesContext(config, runtime, data);
    const cache = new CacheContext(config, runtime, data);
    const context = new HttpContext(config, runtime, data, modes, cache);

    assert.strictEqual(context.server, context.server);
  });

  it("refuses a request without the shared secret", async function () {
    const data = new DataContext(config, runtime);
    const modes = new ModesContext(config, runtime, data);
    const cache = new CacheContext(config, runtime, data);
    const context = new HttpContext(config, runtime, data, modes, cache);
    started = context;
    const port = await context.server.listen(0, "127.0.0.1");

    const path = AskProtocol.CACHE_PATH.fill();

    const response = await fetch(`http://127.0.0.1:${port}${path}`, { method: "DELETE" });

    assert.strictEqual(response.status, 401);
  });

  it("answers the capabilities route with the configured modes", async function () {
    const data = new DataContext(config, runtime);
    const modes = new ModesContext(config, runtime, data);
    const cache = new CacheContext(config, runtime, data);
    const context = new HttpContext(config, runtime, data, modes, cache);
    started = context;
    const port = await context.server.listen(0, "127.0.0.1");
    const path = AskProtocol.CAPABILITIES_PATH.fill({ owner: "o", name: "r" });

    const response = await fetch(`http://127.0.0.1:${port}${path}`, { headers: { [AskProtocol.SECRET_HEADER]: config.secret } });
    const body: unknown = await response.json();

    assert.ok(typeof body === "object" && body !== null && "modes" in body, JSON.stringify(body));
    assert.deepStrictEqual(body.modes, ["diff"]);
  });

  /** The status of the capabilities route on a backend for two instances. */
  async function statusForTwoInstances(query: string): Promise<number> {
    const codeberg = { origin: "https://codeberg.org", url: "https://codeberg.org" };
    const forgejo = new CreateForgejoInstances().run(undefined, [codeberg]);
    const severalConfig = { ...config, forgejo };
    const data = new DataContext(severalConfig, runtime);
    const modes = new ModesContext(severalConfig, runtime, data);
    const cache = new CacheContext(severalConfig, runtime, data);
    started = new HttpContext(severalConfig, runtime, data, modes, cache);
    const port = await started.server.listen(0, "127.0.0.1");
    const path = AskProtocol.CAPABILITIES_PATH.fill({ owner: "o", name: "r" });

    const response = await fetch(`http://127.0.0.1:${port}${path}${query}`, { headers: { [AskProtocol.SECRET_HEADER]: config.secret } });
    await response.text();
    return response.status;
  }

  it("answers for a second instance", async function () {
    assert.strictEqual(await statusForTwoInstances("?origin=https%3A%2F%2Fcodeberg.org"), 200);
  });

  it("refuses a request that doesn't say which of two instances it is about", async function () {
    assert.strictEqual(await statusForTwoInstances(""), 400);
  });
});
