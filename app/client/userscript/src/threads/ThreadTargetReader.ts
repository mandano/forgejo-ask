import type AskTargetDto from "../request/AskTargetDto";
import type ThreadDto from "./ThreadDto";

/** A stored thread's target. Leaves out the parts the thread doesn't have, so targets compare and print cleanly. */
export default class ThreadTargetReader {
  public read(thread: ThreadDto): AskTargetDto {
    if (thread.filePath === undefined) {
      return {};
    }

    if (thread.line === undefined) {
      return { filePath: thread.filePath };
    }

    return thread.orphaned === true
      ? { filePath: thread.filePath, line: thread.line, orphaned: true }
      : { filePath: thread.filePath, line: thread.line };
  }
}
