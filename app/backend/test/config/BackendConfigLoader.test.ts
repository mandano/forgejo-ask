import assert from "node:assert";
import { describe, it } from "node:test";
import BackendConfigLoader from "../../src/config/BackendConfigLoader";
import CreateModelCatalogLoader from "../models/CreateModelCatalogLoader";

const SECRET = "0123456789abcdef0123";
const ORIGIN = "http://localhost:3000";
const HOME_DIR = "/h";
const MODELS = new CreateModelCatalogLoader().run();

describe("BackendConfigLoader", function () {
  it("listens on loopback by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.host, "127.0.0.1");
  });

  it("reads the loopback listen address", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_HOST: "127.0.0.1",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.host, "127.0.0.1");
  });

  it("allows listening on all addresses, for a container", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_HOST: "0.0.0.0",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.host, "0.0.0.0");
  });

  it("rejects a LAN listen address", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_HOST: "192.168.1.5",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_HOST must be one of 127\.0\.0\.1, 0\.0\.0\.0, got "192\.168\.1\.5"/);
  });

  it("rejects the IPv6 any address", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_HOST: "::",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_HOST/);
  });

  it("uses the default port", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.port, 8787);
  });

  it("reads the port", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_PORT: "9000",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.port, 9000);
  });

  it("rejects an invalid port", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_PORT: "80a",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_PORT/);
  });

  it("keeps a repository clone for 14 days by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.repoCacheDays, 14);
  });

  it("reads the days a repository clone is kept", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_REPO_CACHE_DAYS: "30",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.repoCacheDays, 30);
  });

  it("rejects zero days for a kept repository clone", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_REPO_CACHE_DAYS: "0",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_REPO_CACHE_DAYS must be a whole number of days from 1 to 365, got "0"/);
  });

  it("rejects a fraction of a day for a kept repository clone", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_REPO_CACHE_DAYS: "1.5",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_REPO_CACHE_DAYS/);
  });

  it("keeps an unresolved agent session for 30 days by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.sessionDays, 30);
  });

  it("reads the days an unresolved agent session is kept", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_SESSION_DAYS: "7",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.sessionDays, 7);
  });

  it("rejects more than a year for an unresolved agent session", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_SESSION_DAYS: "366",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_SESSION_DAYS must be a whole number of days from 1 to 365, got "366"/);
  });

  it("rejects a short secret", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: "short", FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_SECRET/);
  });

  it("requires the allowed origin", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_ALLOWED_ORIGIN/);
  });

  it("normalizes the allowed origin", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: `${ORIGIN}/some/path` }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.deepStrictEqual(config.forgejo.origins, [ORIGIN]);
  });

  it("loads the model catalog from the environment", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODEL: "claude-sonnet-5-5",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.models.defaultEntry.model, "claude-sonnet-5-5");
  });

  it("stops at a broken model setting", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_EFFORT: "extreme",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_EFFORT/);
  });

  it("defaults to the checkout mode", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.defaultMode, "checkout");
  });

  it("reads the diff mode", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODE: "diff",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.defaultMode, "diff");
  });

  it("accepts api as an alias for the diff mode", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODE: "api",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.defaultMode, "diff");
  });

  it("accepts agent as an alias for the checkout mode", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODE: "agent",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.defaultMode, "checkout");
  });

  it("allows the diff and checkout modes by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.deepStrictEqual(config.modes, ["diff", "checkout"]);
  });

  it("reads the allowed modes, skipping blanks and duplicates", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODES: " checkout, ,agent",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.deepStrictEqual(config.modes, ["checkout"]);
  });

  it("rejects an unknown allowed mode", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODES: "diff,cli",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODES/);
  });

  it("rejects an allowed-mode list without modes", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODES: " , ",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODES must list/);
  });

  it("rejects a default mode that is not allowed", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODES: "diff",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODE "checkout"/);
  });

  it("rejects an unknown mode", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODE: "cli",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODE/);
  });

  it("puts the data in the user cache by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.strictEqual(config.dataDir, "/h/.cache/forgejo-ask");
  });

  it("reads the data directory", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_DATA_DIR: "/srv/ask",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.dataDir, "/srv/ask");
  });

  it("searches no local roots by default", function () {
    const config = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS).load();

    assert.deepStrictEqual(config.localRoots, []);
  });

  it("reads the local roots, skipping blanks", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_LOCAL_ROOTS: "/h/projects: :/srv/src:",
    }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.deepStrictEqual(config.localRoots, ["/h/projects", "/srv/src"]);
  });

  it("rejects a relative local root", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_LOCAL_ROOTS: "/h/src:projects",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_LOCAL_ROOTS must list absolute folders, got "projects"/);
  });

  it("says that the working-copy mode was removed when FORGEJO_ASK_MODES still lists it", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODES: "diff,checkout,working-copy",
      FORGEJO_ASK_LOCAL_ROOTS: "/h/src",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODES names working-copy, a mode that was removed; use checkout/);
  });

  it("says that the working-copy mode was removed when FORGEJO_ASK_MODE still names it", function () {
    const loader = new BackendConfigLoader({
      FORGEJO_ASK_SECRET: SECRET,
      FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN,
      FORGEJO_ASK_MODE: "working-copy",
    }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_MODE names working-copy, a mode that was removed/);
  });

  it("leaves the audit log off by default", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.audit, false);
  });

  it("turns the audit log on", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN, FORGEJO_ASK_AUDIT: "on" }, HOME_DIR, MODELS);

    const config = loader.load();

    assert.strictEqual(config.audit, true);
  });

  it("rejects any other audit value", function () {
    const loader = new BackendConfigLoader({ FORGEJO_ASK_SECRET: SECRET, FORGEJO_ASK_ALLOWED_ORIGIN: ORIGIN, FORGEJO_ASK_AUDIT: "full" }, HOME_DIR, MODELS);

    assert.throws(function () {
      loader.load();
    }, /FORGEJO_ASK_AUDIT must be on or off, got "full"/);
  });
});
