import assert from "node:assert";
import { describe, it } from "node:test";
import StreamEventText from "../../src/model/StreamEventText";

describe("StreamEventText", function () {
  it("repeats the type in the data and ends with a blank line", function () {
    const text = new StreamEventText().format("content_block_stop", { index: 0 });

    assert.strictEqual(text, 'event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n');
  });
});
