import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type ThreadDto from "../threads/ThreadDto";

/** The text to put into Forgejo's comment box: the thread's last answer. */
export default class CommentDraftBuilder {
  /** `undefined` when the thread has no answer yet. */
  public build(thread: ThreadDto): string | undefined {
    const answer = thread.turns.findLast(CommentDraftBuilder.isAnswer);
    const text = answer?.text.trim() ?? "";
    return text === "" ? undefined : text;
  }

  private static isAnswer(this: void, turn: ChatTurnDto): boolean {
    return turn.role === "assistant";
  }
}
