import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoAdmin from "../../src/forgejo/ForgejoAdmin";
import ForgejoCommand from "../../src/forgejo/ForgejoCommand";
import CreateForgejoSettings from "../CreateForgejoSettings";
import CommandRunner from "../process/CommandRunner";

describe("ForgejoAdmin", function () {
  const command = new ForgejoCommand(new CreateForgejoSettings().run());

  it("migrates the database with the run's config", function () {
    const runner = new CommandRunner();

    new ForgejoAdmin(runner, command).migrate();

    assert.deepStrictEqual(runner.callAt(0).args, ["migrate", "--config", "/scratch/forgejo/app.ini", "--work-path", "/scratch/forgejo"]);
  });

  it("creates an admin that needn't change its password", function () {
    const runner = new CommandRunner();

    new ForgejoAdmin(runner, command).createAdmin({ name: "e2e", password: "pw-1234" });

    const call = runner.callAt(0);
    assert.deepStrictEqual(call.args.slice(0, 11), ["admin", "user", "create", "--admin", "--username", "e2e", "--password", "pw-1234", "--email", "e2e@example.invalid", "--must-change-password=false"]);
  });

  it("runs the forgejo binary", function () {
    const runner = new CommandRunner();

    new ForgejoAdmin(runner, command).migrate();

    assert.strictEqual(runner.callAt(0).command, "forgejo");
  });
});
