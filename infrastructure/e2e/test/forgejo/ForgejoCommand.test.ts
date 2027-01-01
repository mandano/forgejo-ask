import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoCommand from "../../src/forgejo/ForgejoCommand";
import CreateForgejoSettings from "../CreateForgejoSettings";

describe("ForgejoCommand", function () {
  const command = new ForgejoCommand(new CreateForgejoSettings().run());

  it("keeps app.ini in the work path", function () {
    assert.strictEqual(command.configPath, "/scratch/forgejo/app.ini");
  });

  it("adds the config and the work path to a subcommand", function () {
    const args = command.args(["admin", "user", "create"]);

    assert.deepStrictEqual(args, ["admin", "user", "create", "--config", "/scratch/forgejo/app.ini", "--work-path", "/scratch/forgejo"]);
  });

  it("gives Forgejo the work path as its home", function () {
    const options = command.options();

    assert.strictEqual(options.env.HOME, "/scratch/forgejo");
  });

  it("passes on no variable but PATH and HOME", function () {
    const options = command.options();

    assert.deepStrictEqual(Object.keys(options.env).sort(), ["HOME", "PATH"]);
  });
});
