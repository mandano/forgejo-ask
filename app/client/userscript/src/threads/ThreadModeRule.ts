import type AskMode from "@forgejo-ask/shared/AskMode";

/**
 * The mode of a thread that didn't name one: threads from before modes existed, and a new
 * thread whose first question used the backend's default. Only the `checkout` mode starts an
 * agent session, so a session id tells the two apart.
 */
export default class ThreadModeRule {
  public modeFor(sessionId: string | undefined): AskMode {
    return sessionId === undefined ? "diff" : "checkout";
  }
}
