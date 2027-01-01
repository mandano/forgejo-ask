import type DiffContextDto from "../../src/request/DiffContextDto";
import type DiffContextSourceInterface from "../../src/request/DiffContextSourceInterface";

/** Resolves a fixed context, or rejects when none is given. Counts the loads. */
export default class DiffContextSource implements DiffContextSourceInterface {
  public loads = 0;

  public constructor(private readonly _context: DiffContextDto | undefined) {}

  public async load(): Promise<DiffContextDto> {
    this.loads++;
    if (this._context === undefined) {
      throw new Error("GET /spike/demo/pulls/1.diff answered 500");
    }
    return this._context;
  }
}
