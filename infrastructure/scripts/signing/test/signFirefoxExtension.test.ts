import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import SigningWorld from "./SigningWorld";

describe("signFirefoxExtension.sh", function () {
  let world: SigningWorld;

  beforeEach(function () {
    world = new SigningWorld();
  });

  afterEach(function () {
    world.remove();
  });

  it("reads both keys from KDE Wallet", function () {
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1");
    world.storeInKWallet("WEB_EXT_API_SECRET", "s3 cr$t");
    const { output } = world.run();

    assert.ok(output.includes("key=user:1 secret=s3 cr$t\n"), output);
  });

  it("asks the wallet named in .env", function () {
    world.writeEnvFile('FORGEJO_ASK_KWALLET="work"\n');
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1", "work");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret", "work");
    const { output } = world.run();

    assert.ok(output.includes("key=user:1 secret=secret\n"), output);
  });

  it("falls back to the Secret Service", function () {
    world.storeInSecretService("WEB_EXT_API_KEY", "user:2");
    world.storeInSecretService("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run();

    assert.ok(output.includes("key=user:2 secret=secret\n"), output);
  });

  it("keeps a key from the environment", function () {
    world.storeInKWallet("WEB_EXT_API_KEY", "wallet");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run({ WEB_EXT_API_KEY: "environment" });

    assert.ok(output.includes("key=environment secret=secret\n"), output);
  });

  it("leaves a key set in .env to sign.ts", function () {
    world.writeEnvFile("WEB_EXT_API_KEY=file\n");
    world.storeInKWallet("WEB_EXT_API_KEY", "wallet");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run();

    assert.ok(output.includes("key= secret=secret\n"), output);
  });

  it("takes an empty or commented line in .env as not set", function () {
    world.writeEnvFile('WEB_EXT_API_KEY="" # from the wallet\n# WEB_EXT_API_SECRET=old\nWEB_EXT_API_SECRET= # too\n');
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run();

    assert.ok(output.includes("key=user:1 secret=secret\n"), output);
  });

  it("doesn't ask the keyring when it is off", function () {
    world.writeEnvFile("FORGEJO_ASK_KEYRING=off\n");
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run();

    assert.match(output, /^WEB_EXT_API_KEY must be set/);
  });

  it("names the missing key and doesn't start the signing", function () {
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1");
    const { exitCode, output } = world.run();

    assert.deepStrictEqual(
      [exitCode, output],
      [1, "Read WEB_EXT_API_KEY from the keyring.\nWEB_EXT_API_SECRET must be set, in .env or the keyring (see .env.example)\n"],
    );
  });

  it("gives podman the names of the keys, not their values", function () {
    const { output } = world.run({ WEB_EXT_API_KEY: "user:1", WEB_EXT_API_SECRET: "secret" });

    assert.ok(output.includes("flags=--env WEB_EXT_API_KEY --env WEB_EXT_API_SECRET\n"), output);
  });

  it("signs in the CI image", function () {
    const { output } = world.run({ WEB_EXT_API_KEY: "user:1", WEB_EXT_API_SECRET: "secret" });

    assert.ok(output.includes("arguments=run in-container -- npm run sign --workspace firefox-extension\n"), output);
  });

  it("submits the listed version in the CI image when asked to", function () {
    const { output } = world.run({ WEB_EXT_API_KEY: "user:1", WEB_EXT_API_SECRET: "secret" }, ["submit"]);

    assert.ok(output.includes("arguments=run in-container -- npm run submit --workspace firefox-extension\n"), output);
  });

  it("reads the keys from the keyring for a submission too", function () {
    world.storeInKWallet("WEB_EXT_API_KEY", "user:1");
    world.storeInKWallet("WEB_EXT_API_SECRET", "secret");
    const { output } = world.run({}, ["submit"]);

    assert.ok(output.includes("key=user:1 secret=secret\n"), output);
  });

  it("refuses a task it doesn't know and starts nothing", function () {
    const { exitCode, output } = world.run({ WEB_EXT_API_KEY: "user:1", WEB_EXT_API_SECRET: "secret" }, ["publish"]);

    assert.deepStrictEqual([exitCode, output.includes("arguments=")], [2, false]);
  });
});
