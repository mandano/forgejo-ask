import assert from "node:assert";
import { describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import OpenThread from "../../src/app/OpenThread";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import CreateThread from "../threads/CreateThread";

describe("OpenThread", function () {
  it("starts without status and with a live abort signal", function () {
    const session = new ThreadSession(new CreateThread().run(), new Clock(new Date()), new ThreadModeRule());

    const thread = new OpenThread({ filePath: "a.ts" }, session);

    assert.deepStrictEqual([thread.status, thread.abort.signal.aborted], ["", false]);
  });
});
