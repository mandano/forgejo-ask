/** One question for the agent, run in a PR worktree. */
type AgentRunDto = {
  /** The worktree; the agent may read only below it. */
  cwd: string;
  prompt: string;
  sessionId: string;
  /** Continue the saved transcript of `sessionId`; otherwise start a new session with that id. */
  resume: boolean;
};

export default AgentRunDto;
