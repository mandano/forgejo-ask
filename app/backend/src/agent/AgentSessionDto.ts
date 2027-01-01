import type AskMode from "@forgejo-ask/shared/AskMode";

/** The agent session a question runs in, ready to start or resume. */
type AgentSessionDto = {
  sessionId: string;
  /** The mode the session runs in, announced to the browser with the `session` event. */
  mode: AskMode;
  /** The folder the agent reads: the worktree of the session's commit. */
  cwd: string;
  /** The commit the session reads. */
  sha?: string;
  /** A saved transcript exists; otherwise a new session is started with `sessionId`. */
  resume: boolean;
  /** Created by this request: the browser doesn't know it yet, so the backend cleans it up on failure. */
  isNew: boolean;
};

export default AgentSessionDto;
