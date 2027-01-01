import type AgentSessionDto from "../../src/agent/AgentSessionDto";

export default class CreateAgentSession {
  public run(overrides: Partial<AgentSessionDto> = {}): AgentSessionDto {
    return {
      sessionId: "0f8fad5b-d9cb-469f-a165-70867728950e",
      mode: "checkout",
      cwd: "/data/worktrees/w1",
      resume: false,
      isNew: true,
      ...overrides,
    };
  }
}
