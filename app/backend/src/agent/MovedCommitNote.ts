import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AgentSessionDto from "./AgentSessionDto";

/**
 * Tells the agent when the page has moved on from the commit its checkout reads. A file view's
 * thread follows its branch or tag, so after a push the reviewer asks about the page's new commit,
 * with line numbers from it, while the session keeps the commit it started on. Without the note, the
 * agent would look for the line at the page's line number in its older checkout.
 */
export default class MovedCommitNote {
  /** The note, or `undefined` when the session reads the page's commit or no commit at all. */
  public text(request: AskRequestDto, session: AgentSessionDto): string | undefined {
    const target = request.target;
    if (session.sha === undefined || target.kind !== "file" || target.sha === session.sha) {
      return undefined;
    }

    return [
      `<note>The page now shows commit ${target.sha}, but your checkout is still at commit ${session.sha}, where this conversation started.`,
      "The file and line in this question are as the page shows them now: in your checkout the same code may be at another line, changed or gone.",
      "Find it by its content, and tell the reviewer when the page's commit may change the answer.</note>",
    ].join(" ");
  }
}
