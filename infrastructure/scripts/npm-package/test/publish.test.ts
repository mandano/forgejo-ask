import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import PublishWorld from "./PublishWorld";

describe("publish.sh", function () {
  const env = { FORGEJO_ASK_NPM_REGISTRY: "https://forgejo.example.org/api/packages/alice/npm", FORGEJO_ASK_NPM_TOKEN: "a-token" };
  let world: PublishWorld | undefined;

  function create(version: string, publishedVersion?: string): PublishWorld {
    world = new PublishWorld(version, publishedVersion);
    return world;
  }

  afterEach(function () {
    world?.remove();
    world = undefined;
  });

  it("publishes a release to the given registry", function () {
    const { publishCalls } = create("1.2.3").run(env);

    assert.deepStrictEqual(publishCalls, ["publish ./app/backend/package --registry https://forgejo.example.org/api/packages/alice/npm/"]);
  });

  for (const version of ["1.2.3.4", "1.2.3+dirty", "1.2.3.4+dirty"]) {
    it(`publishes nothing for ${version}`, function () {
      const { exitCode, publishCalls } = create(version).run(env);

      assert.deepStrictEqual({ exitCode, publishCalls }, { exitCode: 0, publishCalls: [] });
    });
  }

  it("does nothing when the version is already published", function () {
    const { exitCode, publishCalls } = create("1.2.3", "1.2.3").run(env);

    assert.deepStrictEqual({ exitCode, publishCalls }, { exitCode: 0, publishCalls: [] });
  });

  it("gives npm the token for this registry by name only", function () {
    const created = create("1.2.3");
    created.run(env);

    assert.strictEqual(created.userConfig(), "//forgejo.example.org/api/packages/alice/npm/:_authToken=${FORGEJO_ASK_NPM_TOKEN}\n");
  });

  it("never prints the token", function () {
    const { output } = create("1.2.3").run(env);

    assert.ok(!output.includes("a-token"));
  });

  it("refuses to run without a token", function () {
    const { exitCode } = create("1.2.3").run({ ...env, FORGEJO_ASK_NPM_TOKEN: "" });

    assert.notStrictEqual(exitCode, 0);
  });

  it("refuses a registry that is no web address", function () {
    const { exitCode } = create("1.2.3").run({ ...env, FORGEJO_ASK_NPM_REGISTRY: "forgejo.example.org" });

    assert.strictEqual(exitCode, 2);
  });
});
