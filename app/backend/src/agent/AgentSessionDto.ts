import type AskMode from "@forgejo-ask/shared/AskMode";

/** The agent session a question runs in, ready to start or resume. */
type AgentSessionDto = {
  sessionId: string;
  /** The mode the session runs in, announced to the browser with the `session` event. */
  mode: AskMode;
  /** The folder the agent reads: a PR worktree, or the reviewer's working copy. */
  cwd: string;
  /** The commit a `checkout` session reads; missing for the working copy, which is read as it is on disk. */
  sha?: string;
  /** A saved transcript exists; otherwise a new session is started with `sessionId`. */
  resume: boolean;
  /** Created by this request: the browser doesn't know it yet, so the backend cleans it up on failure. */
  isNew: boolean;
};

export default AgentSessionDto;
