import assert from "node:assert";
import { describe, it } from "node:test";
import ModelLabels from "../../src/ui/ModelLabels";
import OutageLabels from "../../src/ui/OutageLabels";
import CreateCapabilities from "../app/CreateCapabilities";

describe("ModelLabels", function () {
  const labels = new ModelLabels(new OutageLabels());

  it("names a model with where its data goes", function () {
    assert.strictEqual(labels.text(CreateCapabilities.OPUS), "Opus (Anthropic API)");
  });

  it("names an unlisted model by its id", function () {
    assert.strictEqual(labels.unlisted("gpt"), "gpt (not offered by the backend)");
  });

  it("names the backend's default model as the default", function () {
    assert.strictEqual(labels.defaultText(CreateCapabilities.OPUS, true, undefined), "Opus (Anthropic API, default)");
  });

  it("says the backend decides when it names no default model", function () {
    assert.strictEqual(labels.defaultText(undefined, true, undefined), "set by the backend");
  });

  it("says the default is unknown while the backend is unknown", function () {
    assert.strictEqual(labels.defaultText(undefined, false, "unreachable"), "default (backend not reached)");
  });

  it("says the default is unknown because the backend rejected the secret", function () {
    assert.strictEqual(labels.defaultText(undefined, false, "secret-rejected"), "default (secret rejected)");
  });

  it("names the model a repository's unset model falls back to", function () {
    assert.strictEqual(labels.sameAsAbove(CreateCapabilities.LOCAL), "same as above (Qwen, local, nothing leaves this machine)");
  });

  it("says only same as above while the fallback is unknown", function () {
    assert.strictEqual(labels.sameAsAbove(undefined), "same as above");
  });
});
