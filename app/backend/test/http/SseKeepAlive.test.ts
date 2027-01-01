import assert from "node:assert";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import SseKeepAlive from "../../src/http/SseKeepAlive";

class Response {
  public readonly chunks: string[] = [];

  public write(chunk: string): boolean {
    this.chunks.push(chunk);
    return true;
  }
}

describe("SseKeepAlive", function () {
  let answer: Promise<void>;
  let finish: () => void;

  beforeEach(function () {
    mock.timers.enable({ apis: ["setInterval"] });
    answer = new Promise(function (resolve) {
      finish = resolve;
    });
  });

  afterEach(function () {
    mock.timers.reset();
  });

  it("writes nothing before the first interval is over", async function () {
    const response = new Response();
    const waiting = new SseKeepAlive(response).during(answer);

    mock.timers.tick(SseKeepAlive.INTERVAL_MS - 1);
    finish();
    await waiting;

    assert.deepStrictEqual(response.chunks, []);
  });

  it("writes a comment after every interval while the answer is open", async function () {
    const response = new Response();
    const waiting = new SseKeepAlive(response).during(answer);

    mock.timers.tick(SseKeepAlive.INTERVAL_MS * 2);
    finish();
    await waiting;

    assert.deepStrictEqual(response.chunks, [": keep-alive\n\n", ": keep-alive\n\n"]);
  });

  it("stops when the answer is complete", async function () {
    const response = new Response();
    finish();
    await new SseKeepAlive(response).during(answer);

    mock.timers.tick(SseKeepAlive.INTERVAL_MS);

    assert.deepStrictEqual(response.chunks, []);
  });

  it("stops when the answer fails", async function () {
    const response = new Response();
    const failed = Promise.reject(new Error("failed"));
    const waiting = new SseKeepAlive(response).during(failed);
    await assert.rejects(waiting);

    mock.timers.tick(SseKeepAlive.INTERVAL_MS);

    assert.deepStrictEqual(response.chunks, []);
  });

  it("passes the answer's failure on", async function () {
    const failed = Promise.reject(new Error("failed"));

    const waiting = new SseKeepAlive(new Response()).during(failed);

    await assert.rejects(waiting, /failed/);
  });
});
