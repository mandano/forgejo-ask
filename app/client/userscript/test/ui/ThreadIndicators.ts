import type AskTargetDto from "../../src/request/AskTargetDto";
import type ThreadIndicatorsInterface from "../../src/ui/ThreadIndicatorsInterface";

export default class ThreadIndicators implements ThreadIndicatorsInterface {
  public refreshes = 0;

  public constructor(private readonly _anchor: Element | undefined = undefined) {}

  public refresh(): void {
    this.refreshes++;
  }

  public anchorFor(_target: AskTargetDto): Element | undefined {
    return this._anchor;
  }
}
