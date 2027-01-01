import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoConfig from "../../src/forgejo/ForgejoConfig";
import CreateForgejoSettings from "../CreateForgejoSettings";

describe("ForgejoConfig", function () {
  const config = new ForgejoConfig();
  const settings = new CreateForgejoSettings().run();

  it("lets Forgejo run as root in its root section, where Forgejo reads that key", function () {
    const text = config.render(settings);
    const rootSection = text.split("\n[")[0];

    assert.match(String(rootSection), /^I_AM_BEING_UNSAFE_RUNNING_AS_ROOT = true$/m);
  });

  it("runs as the given user", function () {
    const text = config.render(settings);

    assert.match(text, /^RUN_USER = tester$/m);
  });

  it("listens on 127.0.0.1 only, on the given port", function () {
    const text = config.render(settings);

    assert.match(text, /^HTTP_ADDR = 127\.0\.0\.1\nHTTP_PORT = 3100$/m);
  });

  it("names its own origin as the root URL", function () {
    const text = config.render(settings);

    assert.match(text, /^ROOT_URL = http:\/\/127\.0\.0\.1:3100\/$/m);
  });

  it("keeps the database below the work path", function () {
    const text = config.render(settings);

    assert.match(text, /^PATH = \/scratch\/forgejo\/forgejo\.db$/m);
  });

  it("skips the installer", function () {
    const text = config.render(settings);

    assert.match(text, /^INSTALL_LOCK = true$/m);
  });

  it("limits diffs so Forgejo shows 'Show more' and 'Load diff'", function () {
    const text = config.render(settings);

    assert.match(text, /^\[git\]\nMAX_GIT_DIFF_FILES = 2\nMAX_GIT_DIFF_LINES = 30$/m);
  });

  it("limits the files per diff page with the setting Forgejo 17 reads too", function () {
    const text = config.render(settings);

    assert.match(text, /^\[ui\]\nDIFF_PAGING_NUM = 2$/m);
  });

  it("builds the origin from the port", function () {
    const origin = config.origin(settings);

    assert.strictEqual(origin, "http://127.0.0.1:3100");
  });
});
