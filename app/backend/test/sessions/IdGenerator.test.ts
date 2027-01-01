import assert from "node:assert";
import { describe, it } from "node:test";
import SessionIdPolicy from "../../src/http/SessionIdPolicy";
import IdGenerator from "../../src/sessions/IdGenerator";

describe("IdGenerator", function () {
  it("creates ids the session id policy accepts", function () {
    const id = new IdGenerator().next();

    assert.strictEqual(new SessionIdPolicy().isValid(id), true);
  });
});
