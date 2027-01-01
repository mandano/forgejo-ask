import assert from "node:assert";
import { describe, it } from "node:test";
import NulSeparatedList from "../src/NulSeparatedList";

describe("NulSeparatedList", function () {
  const list = new NulSeparatedList();

  it("splits at NUL and drops the empty entry after the last one", function () {
    assert.deepStrictEqual(list.parse("a.ts\0dir/b c.ts\0"), ["a.ts", "dir/b c.ts"]);
  });

  it("keeps a newline inside an entry", function () {
    assert.deepStrictEqual(list.parse("odd\nname\0"), ["odd\nname"]);
  });

  it("gives nothing for empty output", function () {
    assert.deepStrictEqual(list.parse(""), []);
  });
});
