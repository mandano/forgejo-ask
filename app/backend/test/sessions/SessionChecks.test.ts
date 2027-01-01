import assert from "node:assert";
import { describe, it } from "node:test";
import SessionChecks from "../../src/sessions/SessionChecks";
import CreateAskRequest from "../ask/CreateAskRequest";
import SessionCheck from "./SessionCheck";

describe("SessionChecks", function () {
  const request = new CreateAskRequest().run();

  it("accepts a request every check accepts", async function () {
    const checks = new SessionChecks([new SessionCheck(), new SessionCheck()]);

    assert.strictEqual(await checks.mismatch(request), undefined);
  });

  it("returns the first mismatch", async function () {
    const checks = new SessionChecks([new SessionCheck(), new SessionCheck("mode"), new SessionCheck("model")]);

    assert.strictEqual(await checks.mismatch(request), "mode");
  });

  it("stops at the first mismatch", async function () {
    const last = new SessionCheck();
    const checks = new SessionChecks([new SessionCheck("mode"), last]);

    await checks.mismatch(request);

    assert.strictEqual(last.requests.length, 0);
  });
});
