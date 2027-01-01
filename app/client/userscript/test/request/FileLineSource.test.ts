import assert from "node:assert";
import { describe, it } from "node:test";
import CreateFileLineSource from "./CreateFileLineSource";

describe("FileLineSource", function () {
  const path = "src/lib/math.ts";

  it("numbers every line of the file from 1", async function () {
    const lines = await new CreateFileLineSource().run("a\nb\nc").lines(path, "right");

    assert.deepStrictEqual(lines, new Map([[1, "a"], [2, "b"], [3, "c"]]));
  });

  it("doesn't count a final line break as another line", async function () {
    const lines = await new CreateFileLineSource().run("a\nb\n").lines(path, "right");

    assert.deepStrictEqual(lines, new Map([[1, "a"], [2, "b"]]));
  });

  it("keeps empty lines", async function () {
    const lines = await new CreateFileLineSource().run("a\n\nb\n").lines(path, "right");

    assert.deepStrictEqual(lines, new Map([[1, "a"], [2, ""], [3, "b"]]));
  });

  it("drops the carriage return of a Windows line break", async function () {
    const lines = await new CreateFileLineSource().run("a\r\nb\r\n").lines(path, "right");

    assert.deepStrictEqual(lines, new Map([[1, "a"], [2, "b"]]));
  });

  it("has no other file", async function () {
    assert.strictEqual(await new CreateFileLineSource().run("a").lines("src/other.ts", "right"), undefined);
  });

  it("has no left side", async function () {
    assert.strictEqual(await new CreateFileLineSource().run("a").lines(path, "left"), undefined);
  });

  it("rejects when the file can't be sent", async function () {
    await assert.rejects(new CreateFileLineSource().run(false).lines(path, "right"));
  });

  it("rejects when the file can't be loaded", async function () {
    await assert.rejects(new CreateFileLineSource().run(undefined).lines(path, "right"));
  });
});
