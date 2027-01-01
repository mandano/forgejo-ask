import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type AskTargetDto from "../request/AskTargetDto";
import type LineContentReader from "../threads/LineContentReader";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type ThreadRepository from "../threads/ThreadRepository";

/**
 * Stores what a line thread's line says, once, so `ThreadRelocation` can find the line again
 * later. Reads the diff or file that the question already loaded. A thread resolved in the
 * meantime stays deleted, since only a stored thread is updated.
 */
export default class ThreadContentCapture {
  public constructor(
    private readonly _source: LineSourceInterface,
    private readonly _repository: ThreadRepository,
    private readonly _reader: LineContentReader,
  ) {}

  public async capture(target: AskTargetDto): Promise<void> {
    const filePath = target.filePath;
    const line = target.line;
    if (filePath === undefined || line === undefined || target.orphaned === true) {
      return;
    }

    const lines = await this.tryLines(filePath, line.side);
    if (lines === undefined) {
      return;
    }

    const content = this._reader.read(lines, line.number);
    const thread = this._repository.find(target);
    if (content === undefined || thread === undefined || thread.content !== undefined) {
      return;
    }

    this._repository.save(target, { ...thread, content });
  }

  private async tryLines(filePath: string, side: LineAnchorDto["side"]): Promise<Map<number, string> | undefined> {
    try {
      return await this._source.lines(filePath, side);
    } catch {
      return undefined;
    }
  }
}
