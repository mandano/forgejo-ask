import assert from "node:assert";
import { describe, it } from "node:test";
import StreamTextReader from "../../src/backend/StreamTextReader";
import BodyStream from "./BodyStream";
import TransportListener from "./TransportListener";

describe("StreamTextReader", function () {
  const reader = new StreamTextReader();
  const signal = new AbortController().signal;

  it("hands over each piece on its own", async function () {
    const body = new BodyStream();
    const listener = new TransportListener();
    body.send("ab");
    body.send("cd");
    body.end();

    await reader.run(body.stream, listener, signal);

    assert.deepStrictEqual(listener.texts, ["ab", "cd"]);
  });

  it("decodes a character split across pieces", async function () {
    const body = new BodyStream();
    const listener = new TransportListener();
    const bytes = new TextEncoder().encode("ä");
    body.send(bytes.subarray(0, 1));
    body.send(bytes.subarray(1));
    body.end();

    await reader.run(body.stream, listener, signal);

    assert.strictEqual(listener.texts.join(""), "ä");
  });

  it("hands over a character cut off at the end as a replacement character", async function () {
    const body = new BodyStream();
    const listener = new TransportListener();
    const bytes = new TextEncoder().encode("ä");
    body.send(bytes.subarray(0, 1));
    body.end();

    await reader.run(body.stream, listener, signal);

    assert.strictEqual(listener.texts.join(""), "\uFFFD");
  });

  it("drops a piece that arrives after an abort", async function () {
    const body = new BodyStream();
    const listener = new TransportListener();
    const controller = new AbortController();
    const done = reader.run(body.stream, listener, controller.signal);

    controller.abort();
    body.send("late");
    await done.catch(function () {});

    assert.deepStrictEqual(listener.texts, []);
  });

  it("rejects after an abort", async function () {
    const body = new BodyStream();
    const controller = new AbortController();
    const done = reader.run(body.stream, new TransportListener(), controller.signal);

    controller.abort();
    body.end();

    await assert.rejects(done, { name: "AbortError" });
  });
});
