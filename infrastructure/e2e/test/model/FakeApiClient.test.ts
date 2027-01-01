import assert from "node:assert";
import { describe, it } from "node:test";
import FakeApiClient from "../../src/model/FakeApiClient";
import CreateFetch from "../CreateFetch";

describe("FakeApiClient", function () {
  const recorded = { method: "POST", url: "/v1/messages", headers: { "x-api-key": "dummy" }, body: { messages: [] } };

  it("reads the recorded requests from the fake", async function () {
    const createFetch = new CreateFetch();
    const client = new FakeApiClient(createFetch.run([() => Response.json([recorded])]), "http://127.0.0.1:3200");

    await client.requests();

    assert.strictEqual(createFetch.callAt(0).url, "http://127.0.0.1:3200/__requests");
  });

  it("returns the recorded requests", async function () {
    const client = new FakeApiClient(new CreateFetch().run([() => Response.json([recorded])]), "http://127.0.0.1:3200");

    const requests = await client.requests();

    assert.deepStrictEqual(requests, [recorded]);
  });

  it("keeps a header sent several times", async function () {
    const twice = { ...recorded, headers: { "set-cookie": ["a", "b"] } };
    const client = new FakeApiClient(new CreateFetch().run([() => Response.json([twice])]), "http://127.0.0.1:3200");

    const requests = await client.requests();

    assert.deepStrictEqual(requests, [twice]);
  });

  it("throws when the fake answers with an error", async function () {
    const client = new FakeApiClient(new CreateFetch().run([() => new Response("", { status: 500 })]), "http://127.0.0.1:3200");

    await assert.rejects(client.requests(), /answered 500/);
  });

  it("throws when the fake answers with no list", async function () {
    const client = new FakeApiClient(new CreateFetch().run([() => Response.json({})]), "http://127.0.0.1:3200");

    await assert.rejects(client.requests(), /with no list/);
  });

  it("throws on a recorded request without a method", async function () {
    const client = new FakeApiClient(new CreateFetch().run([() => Response.json([{ url: "/", headers: {} }])]), "http://127.0.0.1:3200");

    await assert.rejects(client.requests(), /without method, url or headers/);
  });

  it("sends a script to the fake", async function () {
    const createFetch = new CreateFetch();
    const client = new FakeApiClient(createFetch.run([() => new Response(null, { status: 204 })]), "http://127.0.0.1:3200");

    await client.script({ answer: "Scripted.", calls: [] });

    assert.strictEqual(createFetch.callAt(0).url, "http://127.0.0.1:3200/__script");
  });

  it("throws when the fake refuses the script", async function () {
    const client = new FakeApiClient(new CreateFetch().run([() => new Response("", { status: 400 })]), "http://127.0.0.1:3200");

    await assert.rejects(client.script({ answer: "Scripted.", calls: [] }), /refused the script: 400/);
  });
});
