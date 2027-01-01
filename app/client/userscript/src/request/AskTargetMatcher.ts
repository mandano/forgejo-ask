import type AskTargetDto from "./AskTargetDto";

/** An orphaned thread never matches the line it used to be on, so a new thread can start there. */
export default class AskTargetMatcher {
  public matches(a: AskTargetDto, b: AskTargetDto): boolean {
    if (a.filePath !== b.filePath || (a.orphaned === true) !== (b.orphaned === true)) {
      return false;
    }

    if (a.line === undefined || b.line === undefined) {
      return a.line === b.line;
    }

    return a.line.side === b.line.side && a.line.number === b.line.number;
  }
}
