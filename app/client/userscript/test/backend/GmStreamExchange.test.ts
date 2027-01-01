import assert from "node:assert";
import { describe, it } from "node:test";
import GmStreamExchange from "../../src/backend/GmStreamExchange";
import GmXhrExchange from "../../src/backend/GmXhrExchange";
import StreamTextReader from "../../src/backend/StreamTextReader";
import WindowTimer from "../../src/timing/WindowTimer";
import BodyStream from "./BodyStream";
import TransportListener from "./TransportListener";

describe("GmStreamExchange", function () {
  const signal = new AbortController().signal;

  function create(listener: TransportListener, fail: (error: Error) => void = function () {}): GmStreamExchange {
    // The real timer: whether the queue is read by then is what these tests check.
    const timer = new WindowTimer(setTimeout);
    return new GmStreamExchange(new GmXhrExchange(listener), new StreamTextReader(), listener, signal, timer, fail);
  }

  it("reports the status before the stream has any text", function () {
    const listener = new TransportListener();
    const body = new BodyStream();

    create(listener).update({ status: 200, readyState: 2, response: body.stream });

    assert.deepStrictEqual(listener.statuses, [200]);
  });

  it("leaves the stream alone until the status is known", function () {
    const body = new BodyStream();

    create(new TransportListener()).update({ status: 0, readyState: 1, response: body.stream });

    assert.strictEqual(body.stream.locked, false);
  });

  it("reads the stream only once", async function () {
    const listener = new TransportListener();
    const body = new BodyStream();
    const exchange = create(listener);
    exchange.update({ status: 200, readyState: 2, response: body.stream });
    exchange.update({ status: 200, readyState: 3, response: body.stream });
    body.send("ab");
    body.end();

    await exchange.finish({ status: 200, readyState: 4, response: body.stream });

    assert.deepStrictEqual(listener.texts, ["ab"]);
  });

  it("finishes with every queued piece of a stream that is never closed, as by Tampermonkey in Chromium", async function () {
    const listener = new TransportListener();
    const body = new BodyStream();
    const pieces = Array.from({ length: 200 }, (_, index) => `${index} `);
    for (const piece of pieces) {
      body.send(piece);
    }

    await create(listener).finish({ status: 200, readyState: 4, response: body.stream });

    assert.deepStrictEqual(listener.texts, pieces);
  });

  it("finishes an empty body whose stream is never closed", async function () {
    const listener = new TransportListener();
    const body = new BodyStream();

    await create(listener).finish({ status: 204, readyState: 4, response: body.stream });

    assert.deepStrictEqual(listener.statuses, [204]);
  });

  it("forwards responseText when the manager gives no stream", async function () {
    const listener = new TransportListener();

    await create(listener).finish({ status: 200, readyState: 4, responseText: "ab" });

    assert.deepStrictEqual(listener.texts, ["ab"]);
  });

  it("reports a stream that breaks off", async function () {
    const body = new BodyStream();
    const failed = new Promise<Error>(function (resolve) {
      create(new TransportListener(), resolve).update({ status: 200, readyState: 2, response: body.stream });
    });

    body.fail(new Error("connection lost"));
    const error = await failed;

    assert.strictEqual(error.message, "connection lost");
  });
});
