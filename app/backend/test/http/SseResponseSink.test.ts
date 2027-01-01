import assert from "node:assert";
import { describe, it } from "node:test";
import SseEventFormatter from "../../src/http/SseEventFormatter";
import SseResponseSink from "../../src/http/SseResponseSink";

class Response {
  public readonly chunks: string[] = [];

  public write(chunk: string): boolean {
    this.chunks.push(chunk);
    return true;
  }
}

describe("SseResponseSink", function () {
  it("writes each event as an SSE message", function () {
    const response = new Response();
    const sink = new SseResponseSink(response, new SseEventFormatter());

    sink.send({ type: "delta", text: "hi" });

    assert.deepStrictEqual(response.chunks, ['data: {"type":"delta","text":"hi"}\n\n']);
  });
});
