import type AskTargetDto from "../request/AskTargetDto";
import type LineRelocator from "./LineRelocator";
import type LineSourceInterface from "./LineSourceInterface";
import type ThreadDto from "./ThreadDto";

/**
 * Where a line thread belongs in the page's current version: its line, wherever that is now, or its
 * orphan target when the line (or its file) is gone. Nothing for a thread that can't be checked: one
 * about a file or the PR, or one stored without the line's content. Rejects when the lines can't be loaded.
 */
export default class ThreadLocator {
  public constructor(
    private readonly _source: LineSourceInterface,
    private readonly _relocator: LineRelocator,
  ) {}

  public async locate(thread: ThreadDto): Promise<AskTargetDto | undefined> {
    const filePath = thread.filePath;
    const line = thread.line;
    const content = thread.content;
    if (filePath === undefined || line === undefined || content === undefined) {
      return undefined;
    }

    const orphan: AskTargetDto = { filePath, line, orphaned: true };
    const lines = await this._source.lines(filePath, line.side);
    if (lines === undefined) {
      return orphan;
    }

    const number = this._relocator.locate(lines, content, line.number);
    return number === undefined ? orphan : { filePath, line: { side: line.side, number } };
  }
}
