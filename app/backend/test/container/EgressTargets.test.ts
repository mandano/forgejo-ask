import assert from "node:assert";
import { describe, it } from "node:test";
import EgressTargets from "../../src/container/EgressTargets";
import ModelEndpoints from "../../src/models/ModelEndpoints";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("EgressTargets", function () {
  const targets = new EgressTargets(new ModelEndpoints({}));
  const createConfig = new CreateBackendConfig();

  it("names the models' endpoints and each Forgejo when a mode uses git", function () {
    const other = { origin: "https://codeberg.org", url: "https://codeberg.org" };
    const forgejo = new CreateForgejoInstances().run(undefined, [other]);
    const config = createConfig.run({ forgejo, modes: ["diff", "checkout"] });

    const urls = targets.urls(config);

    assert.deepStrictEqual(urls, ["https://api.anthropic.com", "http://localhost:3000", "https://codeberg.org"]);
  });

  it("names a Forgejo for the working-copy mode too, which asks it for the PR's head", function () {
    const config = createConfig.run({ modes: ["working-copy"] });

    const urls = targets.urls(config);

    assert.ok(urls.includes("http://localhost:3000"));
  });

  it("names no Forgejo when only the diff mode is on", function () {
    const config = createConfig.run({ modes: ["diff"] });

    const urls = targets.urls(config);

    assert.deepStrictEqual(urls, ["https://api.anthropic.com"]);
  });

  it("adds the scheme's port to a URL without one", function () {
    const authorities = targets.authorities(["https://api.anthropic.com", "http://git.example.org/forgejo"]);

    assert.deepStrictEqual(authorities, ["api.anthropic.com:443", "git.example.org:80"]);
  });

  it("lists a host and port once", function () {
    const authorities = targets.authorities(["http://localhost:11434/v1", "http://localhost:11434/other"]);

    assert.deepStrictEqual(authorities, ["localhost:11434"]);
  });
});
