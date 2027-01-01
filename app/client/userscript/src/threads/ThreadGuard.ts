import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import type LineContentGuard from "./LineContentGuard";
import type ThreadDto from "./ThreadDto";
import type ThreadModeRule from "./ThreadModeRule";
import type ThreadTurnDto from "./ThreadTurnDto";

/** Narrows parsed `localStorage` contents to a `ThreadDto`; anything else is treated as no thread. */
export default class ThreadGuard {
  public constructor(
    private readonly _modes: AskModeGuard,
    private readonly _rule: ThreadModeRule,
    private readonly _content: LineContentGuard,
    private readonly _tools: ToolCallGuard,
  ) {}

  public check(value: unknown): ThreadDto | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    const rawFilePath = "filePath" in value ? value.filePath : undefined;
    const filePath = this.filePath(rawFilePath);
    if (filePath === "invalid") {
      return undefined;
    }

    if (!("updatedAt" in value) || typeof value.updatedAt !== "string") {
      return undefined;
    }

    const turns = "turns" in value ? this.turns(value.turns) : undefined;
    if (turns === undefined) {
      return undefined;
    }

    const rawLine = "line" in value ? value.line : undefined;
    const line = this.line(rawLine);
    if (line === "invalid" || (filePath === undefined && line !== undefined)) {
      return undefined;
    }

    // The key of an orphaned thread differs from its line's key, so a wrong flag would make it unreachable.
    const orphaned = "orphaned" in value ? value.orphaned : undefined;
    if (orphaned !== undefined && typeof orphaned !== "boolean") {
      return undefined;
    }

    if (orphaned === true && line === undefined) {
      return undefined;
    }

    const thread: ThreadDto = { filePath, line, turns, updatedAt: value.updatedAt };
    if (orphaned === true) {
      thread.orphaned = true;
    }

    // Malformed content only costs the relocation; the thread stays where it is.
    const content = line !== undefined && "content" in value ? this._content.check(value.content) : undefined;
    if (content !== undefined) {
      thread.content = content;
    }

    // A malformed session id is dropped rather than the thread: the turns are still readable.
    if ("sessionId" in value && typeof value.sessionId === "string" && value.sessionId !== "") {
      thread.sessionId = value.sessionId;
    }

    // Threads from before modes existed have none; a malformed one is inferred the same way.
    const rawMode = "mode" in value ? value.mode : undefined;
    thread.mode = this._modes.check(rawMode) ?? this._rule.modeFor(thread.sessionId);

    // Threads from before models could be chosen have none and use the backend's default; so does a malformed one.
    if ("model" in value && typeof value.model === "string" && value.model !== "") {
      thread.model = value.model;
    }

    return thread;
  }

  /** Missing for a PR thread. */
  private filePath(value: unknown): string | undefined | "invalid" {
    if (value === undefined) {
      return undefined;
    }

    return typeof value === "string" && value !== "" ? value : "invalid";
  }

  private line(value: unknown): LineAnchorDto | undefined | "invalid" {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== "object" || value === null || !("side" in value) || !("number" in value)) {
      return "invalid";
    }

    const side = value.side;
    const number = value.number;
    if ((side !== "left" && side !== "right") || typeof number !== "number") {
      return "invalid";
    }

    return { side, number };
  }

  private turns(value: unknown): ThreadTurnDto[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }

    const turns: ThreadTurnDto[] = [];
    for (const entry of value) {
      const turn = this.turn(entry);
      if (turn === undefined) {
        return undefined;
      }
      turns.push(turn);
    }

    return turns;
  }

  private turn(entry: unknown): ThreadTurnDto | undefined {
    if (typeof entry !== "object" || entry === null || !("role" in entry) || !("text" in entry)) {
      return undefined;
    }

    const role = entry.role;
    const text = entry.text;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string") {
      return undefined;
    }

    const turn: ThreadTurnDto = { role, text };
    const rawTools = "tools" in entry ? entry.tools : undefined;
    const tools = this.tools(rawTools);
    if (tools.length > 0) {
      turn.tools = tools;
    }

    return turn;
  }

  /** A malformed call is dropped rather than the thread: the turns are still readable. */
  private tools(value: unknown): ToolCallDto[] {
    if (!Array.isArray(value)) {
      return [];
    }

    const calls: ToolCallDto[] = [];
    for (const entry of value) {
      const call = this._tools.check(entry);
      if (call !== undefined) {
        calls.push(call);
      }
    }

    return calls;
  }
}
