import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import CheckoutToolPolicyFactory from "../../../../src/agent/CheckoutToolPolicyFactory";
import ToolCallDescriber from "../../../../src/agent/ToolCallDescriber";
import WorkspaceToolGuard from "../../../../src/agent/WorkspaceToolGuard";
import DataPaths from "../../../../src/files/DataPaths";
import NodeFileSystem from "../../../../src/files/NodeFileSystem";
import AgentEnvironment from "../../../../src/providers/anthropic/agent/AgentEnvironment";
import AgentOptionsFactory from "../../../../src/providers/anthropic/agent/AgentOptionsFactory";

/** An options factory with data below `/data` and the key `sk-test`. */
export default class CreateAgentOptionsFactory {
  public run(env: Record<string, string | undefined> = {}): AgentOptionsFactory {
    const files = new NodeFileSystem();
    const policies = new CheckoutToolPolicyFactory(new WorkspaceToolGuard(files));
    const describer = new ToolCallDescriber(files, new ToolCallGuard());
    const environment = new AgentEnvironment(env, new DataPaths("/data"), [], { apiKey: "sk-test", baseUrl: undefined });
    return new AgentOptionsFactory(policies, describer, environment, "system", "claude-opus-5-5", "high");
  }
}
