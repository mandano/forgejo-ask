import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import CapabilitiesGuard from "../../src/backend/CapabilitiesGuard";

describe("CapabilitiesGuard", function () {
  const guard = new CapabilitiesGuard(new AskModeGuard(), new TargetKindGuard());
  const clone = { id: "a".repeat(32), label: "projects/demo" };
  const opus = { id: "opus", label: "Opus", retention: "Anthropic API", modes: ["diff", "checkout"] };
  const local = { id: "local", label: "Qwen", retention: "local, nothing leaves this machine", modes: ["diff"] };

  it("accepts a valid reply", function () {
    const reply = { modes: ["diff", "checkout"], defaultMode: "checkout", targets: ["pr", "commit", "file"], localRepos: [clone], models: [opus, local], defaultModel: "opus" };

    assert.deepStrictEqual(guard.check(reply), reply);
  });

  it("reads a reply without targets as one from a backend that answers PR questions only", function () {
    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [] });

    if (checked === undefined) {
      assert.fail("reply should be accepted");
    }
    assert.deepStrictEqual(checked.targets, ["pr"]);
  });

  it("drops unknown and repeated target kinds", function () {
    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", targets: ["commit", "folder", "commit", 3], localRepos: [] });

    if (checked === undefined) {
      assert.fail("reply should be accepted");
    }
    assert.deepStrictEqual(checked.targets, ["commit"]);
  });

  it("gives a reply without models none, as from a backend that can't choose them", function () {
    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [] });
  });

  it("drops a default model that isn't listed", function () {
    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models: [local], defaultModel: "opus" });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [local] });
  });

  it("drops malformed and repeated models", function () {
    const models = [local, { ...opus, id: "" }, { ...opus, retention: 1 }, { id: "x", label: "X", retention: "r" }, null, local];

    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [local] });
  });

  it("drops modes of a model that this userscript doesn't know", function () {
    const future = { ...local, modes: ["diff", "everything"] };

    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models: [future] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [local] });
  });

  it("drops a model without a known mode, since it can't be picked", function () {
    const future = { ...local, modes: ["everything"] };

    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models: [future] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [] });
  });

  it("names a model without a label by its id", function () {
    const unlabelled = { ...local, label: "" };

    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models: [unlabelled] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [{ ...local, label: "local" }] });
  });

  it("drops fields other than id, label, retention and modes of a model", function () {
    const checked = guard.check({ modes: ["diff"], defaultMode: "diff", localRepos: [], models: [{ ...local, baseUrl: "http://localhost:11434/v1" }] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [local] });
  });

  it("keeps the days a kept clone lasts", function () {
    const checked = guard.check({ modes: ["checkout"], defaultMode: "checkout", localRepos: [], repoCacheDays: 14 });

    assert.deepStrictEqual(checked, { modes: ["checkout"], defaultMode: "checkout", targets: ["pr"], localRepos: [], models: [], repoCacheDays: 14 });
  });

  it("drops days that aren't a positive whole number", function () {
    const checked = guard.check({ modes: ["checkout"], defaultMode: "checkout", localRepos: [], repoCacheDays: 0 });

    assert.deepStrictEqual(checked, { modes: ["checkout"], defaultMode: "checkout", targets: ["pr"], localRepos: [], models: [] });
  });

  it("drops unknown and repeated modes", function () {
    const checked = guard.check({ modes: ["diff", "everything", "diff"], defaultMode: "diff", localRepos: [] });

    assert.deepStrictEqual(checked, { modes: ["diff"], defaultMode: "diff", targets: ["pr"], localRepos: [], models: [] });
  });

  it("drops malformed local clones", function () {
    const checked = guard.check({ modes: [], defaultMode: "diff", localRepos: [clone, { id: "", label: "x" }, { id: 1, label: "y" }, null] });

    assert.deepStrictEqual(checked, { modes: [], defaultMode: "diff", targets: ["pr"], localRepos: [clone], models: [] });
  });

  it("drops fields other than id and label of a clone", function () {
    const checked = guard.check({ modes: [], defaultMode: "diff", localRepos: [{ ...clone, path: "/home/someone/demo" }] });

    assert.deepStrictEqual(checked, { modes: [], defaultMode: "diff", targets: ["pr"], localRepos: [clone], models: [] });
  });

  it("rejects an unknown default mode", function () {
    assert.strictEqual(guard.check({ modes: ["diff"], defaultMode: "everything", localRepos: [] }), undefined);
  });

  it("rejects modes that are not a list", function () {
    assert.strictEqual(guard.check({ modes: "diff", defaultMode: "diff", localRepos: [] }), undefined);
  });

  it("rejects a reply without local clones", function () {
    assert.strictEqual(guard.check({ modes: ["diff"], defaultMode: "diff" }), undefined);
  });

  it("rejects a non-object", function () {
    assert.strictEqual(guard.check(null), undefined);
  });
});
