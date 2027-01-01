import type AskModeGuard from "./AskModeGuard";
import type ProtocolEventDto from "./ProtocolEventDto";
import type StreamEventDto from "./StreamEventDto";
import type ToolCallGuard from "./ToolCallGuard";

/** Narrows an untrusted, already parsed JSON value to a `StreamEventDto` or a `ProtocolEventDto`. */
export default class StreamEventGuard {
  public constructor(
    private readonly _modes: AskModeGuard,
    private readonly _tools: ToolCallGuard,
  ) {}

  public check(value: unknown): StreamEventDto | ProtocolEventDto | undefined {
    if (typeof value !== "object" || value === null || !("type" in value)) {
      return undefined;
    }

    if (value.type === "protocol" && "version" in value && Number.isSafeInteger(value.version)) {
      return this.protocol(value.version);
    }

    if (value.type === "session" && "sessionId" in value && typeof value.sessionId === "string") {
      return this.session(value.sessionId, value);
    }

    if (value.type === "done") {
      return { type: "done" };
    }

    if (value.type === "delta" && "text" in value && typeof value.text === "string") {
      return { type: "delta", text: value.text };
    }

    if (value.type === "tool" && "call" in value) {
      return this.tool(value.call);
    }

    if (value.type === "error" && "message" in value && typeof value.message === "string") {
      return { type: "error", message: value.message };
    }

    return undefined;
  }

  /** A version below 1 is no version at all. */
  private protocol(version: unknown): ProtocolEventDto | undefined {
    if (typeof version !== "number" || version < 1) {
      return undefined;
    }

    return { type: "protocol", version };
  }

  private tool(value: unknown): StreamEventDto | undefined {
    const call = this._tools.check(value);
    return call === undefined ? undefined : { type: "tool", call };
  }

  /** An unknown mode is dropped, so the browser falls back to inferring it; so is a model that isn't a non-empty string. */
  private session(sessionId: string, value: object): StreamEventDto {
    const event: StreamEventDto = { type: "session", sessionId };
    const rawMode: unknown = Reflect.get(value, "mode");
    const mode = this._modes.check(rawMode);
    if (mode !== undefined) {
      event.mode = mode;
    }

    const model: unknown = Reflect.get(value, "model");
    if (typeof model === "string" && model !== "") {
      event.model = model;
    }

    return event;
  }
}
