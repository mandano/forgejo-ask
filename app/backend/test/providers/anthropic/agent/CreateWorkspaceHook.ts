import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import ToolCallDescriber from "../../../../src/agent/ToolCallDescriber";
import ToolCallLog from "../../../../src/agent/ToolCallLog";
import type ToolPolicyInterface from "../../../../src/agent/ToolPolicyInterface";
import NodeFileSystem from "../../../../src/files/NodeFileSystem";
import WorkspaceHook from "../../../../src/providers/anthropic/agent/WorkspaceHook";

/** The hook of a run in `/w` with the given policy. */
export default class CreateWorkspaceHook {
  public run(policy: ToolPolicyInterface, calls = new ToolCallLog()): WorkspaceHook {
    const describer = new ToolCallDescriber(new NodeFileSystem(), new ToolCallGuard());
    return new WorkspaceHook(policy, describer, calls, "/w");
  }
}
