import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";

/** The tool calls of one agent run that haven't been sent to the browser yet. */
export default class ToolCallLog {
  private _calls: ToolCallDto[] = [];

  public add(call: ToolCallDto): void {
    this._calls.push(call);
  }

  /** Returns the calls added since the last time, and forgets them. */
  public drain(): ToolCallDto[] {
    const calls = this._calls;
    this._calls = [];
    return calls;
  }
}
