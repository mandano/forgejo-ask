import Answerer from "./Answerer";

/** Runs a callback while the answer is open and silent, then yields one delta. */
export default class SilentAnswerer extends Answerer {
  public constructor(private readonly _whileSilent: () => void) {
    super([]);
  }

  public override async *stream(): AsyncIterable<string> {
    // The caller first gets the open stream, as with a real model.
    await Promise.resolve();
    this._whileSilent();
    yield "late";
  }
}
