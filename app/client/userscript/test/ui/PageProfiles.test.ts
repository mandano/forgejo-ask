import assert from "node:assert";
import { describe, it } from "node:test";
import PageProfiles from "../../src/ui/PageProfiles";

describe("PageProfiles", function () {
  const profiles = new PageProfiles();

  it("lets a PR page promote answers", function () {
    const profile = profiles.for({ kind: "pr", owner: "spike", repo: "demo", number: 1 });

    assert.deepStrictEqual([profile.buttonLabel, profile.promotable], ["Ask about PR", true]);
  });

  it("keeps a commit page from promoting answers", function () {
    const profile = profiles.for({ kind: "commit", owner: "spike", repo: "p11", sha: "a".repeat(40) });

    assert.deepStrictEqual([profile.buttonLabel, profile.promotable], ["Ask about commit", false]);
  });

  it("keeps a file view from promoting answers, and names what its diff mode sends", function () {
    const sha = "a".repeat(40);
    const profile = profiles.for({ kind: "file", owner: "spike", repo: "p11", refKind: "branch", ref: "main", sha, path: "a.ts" });

    assert.deepStrictEqual([profile.promotable, profile.diffModeLabel, profile.lineSides], [false, "only this file", false]);
  });
});
