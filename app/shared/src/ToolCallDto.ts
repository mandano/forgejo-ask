import type ToolName from "./ToolName";

/**
 * One tool call of the agent: what it asked for, never what it got back. Paths are relative to the
 * folder the agent works in; a path outside it is given as the agent wrote it.
 */
type ToolCallDto = {
  name: ToolName;
  /** The file of a `Read`, the pattern of a `Grep` or `Glob`. */
  target: string;
  /** The file or folder a `Grep` or `Glob` searched; missing for the whole folder the agent works in. */
  within?: string;
  /** The backend refused the call, so the agent got nothing. */
  denied?: boolean;
};

export default ToolCallDto;
