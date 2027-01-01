import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import CheckoutToolPolicyFactory from "../../src/agent/CheckoutToolPolicyFactory";
import WorkspaceToolGuard from "../../src/agent/WorkspaceToolGuard";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateTempDir from "../files/CreateTempDir";

describe("CheckoutToolPolicy", function () {
  const temp = new CreateTempDir();
  const factory = new CheckoutToolPolicyFactory(new WorkspaceToolGuard(new NodeFileSystem()));

  afterEach(async function () {
    await temp.remove();
  });

  it("denies what the workspace guard denies", async function () {
    const policy = factory.create(await temp.run());

    assert.match(String(await policy.before("Bash", { command: "ls" })), /Bash is not available/);
  });

  it("allows a call inside the worktree", async function () {
    const root = await temp.run();

    assert.strictEqual(await factory.create(root).before("Glob", { pattern: "*.ts", path: root }), undefined);
  });

  it("passes every result on unchanged", async function () {
    const policy = factory.create(await temp.run());

    assert.strictEqual(await policy.after("Glob", {}, { filenames: ["a.ts"] }), undefined);
  });
});
