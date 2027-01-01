import assert from "node:assert";
import { describe, it } from "node:test";
import Poll from "../../src/process/Poll";

describe("Poll", function () {
  it("checks again until the check returns true", async function () {
    let checks = 0;

    await new Poll(5, 1).until("the third check", async function () {
      checks++;
      return checks === 3;
    });

    assert.strictEqual(checks, 3);
  });

  it("throws after the last attempt", async function () {
    const poll = new Poll(3, 1);

    await assert.rejects(
      poll.until("something", async function () {
        return false;
      }),
      /Gave up waiting for something after 3 attempts/,
    );
  });
});
