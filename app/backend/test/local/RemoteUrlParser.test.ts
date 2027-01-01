import assert from "node:assert";
import { describe, it } from "node:test";
import RemoteUrlParser from "../../src/local/RemoteUrlParser";

describe("RemoteUrlParser", function () {
  const parser = new RemoteUrlParser();

  it("reads an HTTP URL", function () {
    assert.deepStrictEqual(parser.parse("http://localhost:3000/spike/demo"), { host: "localhost", path: "spike/demo" });
  });

  it("reads an SSH URL with user and port", function () {
    assert.deepStrictEqual(parser.parse("ssh://git@localhost:2222/spike/demo.git"), { host: "localhost", path: "spike/demo" });
  });

  it("reads an scp-like URL", function () {
    assert.deepStrictEqual(parser.parse("git@git.example.org:spike/demo.git"), { host: "git.example.org", path: "spike/demo" });
  });

  it("drops credentials from an HTTP URL", function () {
    assert.deepStrictEqual(parser.parse("https://user:token@git.example.org/spike/demo.git"), { host: "git.example.org", path: "spike/demo" });
  });

  it("lower-cases host and path", function () {
    assert.deepStrictEqual(parser.parse("https://Git.Example.org/Spike/Demo.git"), { host: "git.example.org", path: "spike/demo" });
  });

  it("ignores a trailing slash", function () {
    assert.deepStrictEqual(parser.parse("https://git.example.org/spike/demo/"), { host: "git.example.org", path: "spike/demo" });
  });

  it("keeps a sub-path", function () {
    assert.deepStrictEqual(parser.parse("https://example.org/git/spike/demo.git"), { host: "example.org", path: "git/spike/demo" });
  });

  it("gives nothing for a local path", function () {
    assert.strictEqual(parser.parse("/srv/git/demo.git"), undefined);
  });

  it("gives nothing for a file URL", function () {
    assert.strictEqual(parser.parse("file:///srv/git/demo.git"), undefined);
  });

  it("gives nothing for a URL without a path", function () {
    assert.strictEqual(parser.parse("https://git.example.org/"), undefined);
  });

  it("gives nothing for a URL it can't parse", function () {
    assert.strictEqual(parser.parse("http://[broken/spike/demo"), undefined);
  });
});
