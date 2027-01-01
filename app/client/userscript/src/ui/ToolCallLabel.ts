import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";

/** The texts of the tool list under an answer's heading. */
export default class ToolCallLabel {
  /** The heading: "3 tool calls, 1 denied". */
  public summary(calls: ToolCallDto[]): string {
    const count = calls.length === 1 ? "1 tool call" : `${calls.length} tool calls`;
    const denied = calls.filter((call) => call.denied === true).length;
    return denied === 0 ? count : `${count}, ${denied} denied`;
  }

  /** One call: "Read src/a.ts", "Grep Greeter in src", "denied: Read ../.env". */
  public call(call: ToolCallDto): string {
    const prefix = call.denied === true ? "denied: " : "";
    const within = call.within === undefined ? "" : ` in ${call.within}`;
    return `${prefix}${call.name} ${call.target}${within}`;
  }
}
