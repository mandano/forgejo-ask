import assert from "node:assert";
import { describe, it } from "node:test";
import HttpProbe from "../../src/process/HttpProbe";
import CreateFetch from "../CreateFetch";

describe("HttpProbe", function () {
  it("is up when the URL answers with a success status", async function () {
    const fetchDouble = new CreateFetch().run([() => new Response("ok")]);

    const up = await new HttpProbe(fetchDouble).isUp("http://127.0.0.1:1/api/healthz");

    assert.strictEqual(up, true);
  });

  it("is not up when the URL answers with an error status", async function () {
    const fetchDouble = new CreateFetch().run([() => new Response("", { status: 503 })]);

    const up = await new HttpProbe(fetchDouble).isUp("http://127.0.0.1:1/api/healthz");

    assert.strictEqual(up, false);
  });

  it("is not up when the connection fails", async function () {
    const fetchDouble = new CreateFetch().run([() => undefined]);

    const up = await new HttpProbe(fetchDouble).isUp("http://127.0.0.1:1/api/healthz");

    assert.strictEqual(up, false);
  });
});
