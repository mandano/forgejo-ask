import assert from "node:assert";
import { describe, it } from "node:test";
import RunInfoCodec from "../../src/run/RunInfoCodec";
import CreateRunInfo from "./CreateRunInfo";

describe("RunInfoCodec", function () {
  const codec = new RunInfoCodec();
  const info = new CreateRunInfo().run();

  it("decodes what it encoded", function () {
    const text = codec.encode(info);

    assert.deepStrictEqual(codec.decode(text), info);
  });

  it("tells how to fix a missing variable", function () {
    assert.throws(function () {
      codec.decode(undefined);
    }, /FORGEJO_ASK_E2E_RUN is not set; run the specs through the global setup/);
  });

  it("rejects a field of the wrong type", function () {
    const text = JSON.stringify({ ...info, secret: 42 });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks the string secret/);
  });

  it("rejects a PR number that isn't a number", function () {
    const text = JSON.stringify({ ...info, pullRequests: { chromium: "1" } });

    assert.throws(function () {
      codec.decode(text);
    }, /no PR number for chromium in pullRequests/);
  });

  it("rejects a large PR number that isn't a number", function () {
    const text = JSON.stringify({ ...info, largePullRequests: { firefox: null } });

    assert.throws(function () {
      codec.decode(text);
    }, /no PR number for firefox in largePullRequests/);
  });

  it("rejects missing large PRs", function () {
    const text = JSON.stringify({ ...info, largePullRequests: undefined });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks largePullRequests/);
  });

  it("rejects missing page commits", function () {
    const text = JSON.stringify({ ...info, pageCommits: undefined });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks pageCommits/);
  });

  it("rejects a page commit that isn't an object", function () {
    const text = JSON.stringify({ ...info, pageCommits: { chromium: "abc" } });

    assert.throws(function () {
      codec.decode(text);
    }, /no page commit for chromium/);
  });

  it("rejects a page commit without its sha", function () {
    const text = JSON.stringify({ ...info, pageCommits: { firefox: { branch: "pages/firefox" } } });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks the string sha/);
  });

  it("rejects missing anchoring PRs", function () {
    const text = JSON.stringify({ ...info, anchoringPullRequests: undefined });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks anchoringPullRequests/);
  });

  it("rejects an anchoring PR that isn't an object", function () {
    const text = JSON.stringify({ ...info, anchoringPullRequests: { chromium: 5 } });

    assert.throws(function () {
      codec.decode(text);
    }, /no anchoring PR for chromium/);
  });

  it("rejects an anchoring PR without a number", function () {
    const text = JSON.stringify({ ...info, anchoringPullRequests: { firefox: { branch: "b", firstCommit: "1", secondCommit: "2" } } });

    assert.throws(function () {
      codec.decode(text);
    }, /no PR number for firefox in anchoringPullRequests/);
  });

  it("rejects an anchoring PR without its second commit", function () {
    const text = JSON.stringify({ ...info, anchoringPullRequests: { firefox: { number: 6, branch: "b", firstCommit: "1" } } });

    assert.throws(function () {
      codec.decode(text);
    }, /lacks the string secondCommit/);
  });

  it("rejects JSON that isn't an object", function () {
    assert.throws(function () {
      codec.decode("null");
    }, /is not an object/);
  });
});
