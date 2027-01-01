import type ToolCallDto from "./ToolCallDto";
import type ToolName from "./ToolName";

/** Narrows an untrusted value (a stream event, `localStorage`) to a `ToolCallDto`. */
export default class ToolCallGuard {
  private static readonly NAMES: readonly ToolName[] = ["Read", "Grep", "Glob"];

  public check(value: unknown): ToolCallDto | undefined {
    if (typeof value !== "object" || value === null || !("name" in value) || !("target" in value)) {
      return undefined;
    }

    const name = this.name(value.name);
    if (name === undefined || typeof value.target !== "string") {
      return undefined;
    }

    const call: ToolCallDto = { name, target: value.target };
    if ("within" in value && typeof value.within === "string") {
      call.within = value.within;
    }

    if ("denied" in value && value.denied === true) {
      call.denied = true;
    }

    return call;
  }

  /** The tool of that name, or `undefined` for one the agent doesn't have. */
  public name(value: unknown): ToolName | undefined {
    return ToolCallGuard.NAMES.find((name) => name === value);
  }
}
