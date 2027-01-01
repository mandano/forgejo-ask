import assert from "node:assert";
import { describe, it } from "node:test";
import BodyReader from "../../src/http/BodyReader";
import BodyTooLargeError from "../../src/http/BodyTooLargeError";

async function* chunks(...parts: (Buffer | string)[]): AsyncIterable<Buffer | string> {
  for (const part of parts) {
    yield part;
  }
}

describe("BodyReader", function () {
  it("joins the chunks", async function () {
    const reader = new BodyReader(100);
    const body = chunks(Buffer.from("{\"a\":"), "1}");

    const text = await reader.read(body);

    assert.strictEqual(text, "{\"a\":1}");
  });

  it("decodes a character split across chunks", async function () {
    const reader = new BodyReader(100);
    const bytes = Buffer.from("ä");
    const body = chunks(bytes.subarray(0, 1), bytes.subarray(1));

    const text = await reader.read(body);

    assert.strictEqual(text, "ä");
  });

  it("rejects a body over the limit", async function () {
    const reader = new BodyReader(3);
    const body = chunks("ab", "cd");

    await assert.rejects(reader.read(body), BodyTooLargeError);
  });
});
