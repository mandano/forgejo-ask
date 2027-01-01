import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type DiffFileFinder from "../diff/DiffFileFinder";
import type DiffSideLines from "../diff/DiffSideLines";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type DiffContextSourceInterface from "./DiffContextSourceInterface";

/** The lines a PR's or commit's diff shows of one side of a file. Lines outside every hunk are missing. */
export default class DiffLineSource implements LineSourceInterface {
  public constructor(
    private readonly _context: DiffContextSourceInterface,
    private readonly _finder: DiffFileFinder,
    private readonly _sides: DiffSideLines,
  ) {}

  public async lines(filePath: string, side: LineAnchorDto["side"]): Promise<Map<number, string> | undefined> {
    const context = await this._context.load();
    const file = this._finder.find(context.files, filePath);
    return file === undefined ? undefined : this._sides.of(file, side);
  }
}
