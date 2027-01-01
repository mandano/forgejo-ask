import assert from "node:assert";
import { describe, it } from "node:test";
import RemoteUrlMatcher from "../../src/local/RemoteUrlMatcher";
import RemoteUrlParser from "../../src/local/RemoteUrlParser";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("RemoteUrlMatcher", function () {
  const parser = new RemoteUrlParser();
  const matcher = new RemoteUrlMatcher(parser, new CreateForgejoInstances().run());

  it("matches the same repository over HTTP", function () {
    assert.strictEqual(matcher.matches("http://localhost:3000/spike/demo", "spike/demo"), true);
  });

  it("matches the same repository over SSH on another port", function () {
    assert.strictEqual(matcher.matches("ssh://git@localhost:2222/spike/demo.git", "spike/demo"), true);
  });

  it("matches regardless of case", function () {
    assert.strictEqual(matcher.matches("http://localhost:3000/Spike/Demo.git", "spike/DEMO"), true);
  });

  it("doesn't match another host", function () {
    assert.strictEqual(matcher.matches("https://github.com/spike/demo.git", "spike/demo"), false);
  });

  it("doesn't match another repository", function () {
    assert.strictEqual(matcher.matches("http://localhost:3000/spike/other", "spike/demo"), false);
  });

  it("doesn't match a local path", function () {
    assert.strictEqual(matcher.matches("/srv/git/spike/demo.git", "spike/demo"), false);
  });

  it("matches an HTTP remote that has Forgejo's sub-path", function () {
    const below = new RemoteUrlMatcher(parser, new CreateForgejoInstances().run("https://example.org/git"));

    assert.strictEqual(below.matches("https://example.org/git/spike/demo.git", "spike/demo"), true);
  });

  it("matches an SSH remote without Forgejo's sub-path", function () {
    const below = new RemoteUrlMatcher(parser, new CreateForgejoInstances().run("https://example.org/git"));

    assert.strictEqual(below.matches("git@example.org:spike/demo.git", "spike/demo"), true);
  });

  it("doesn't match the same name on another allowed instance", function () {
    const codeberg = "https://codeberg.org";
    const both = new RemoteUrlMatcher(parser, new CreateForgejoInstances().run(undefined, [{ origin: codeberg, url: codeberg }]));

    assert.strictEqual(both.matches("git@codeberg.org:spike/demo.git", CreateForgejoInstances.REPO), false);
  });
});
