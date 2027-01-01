import type AskMode from "./AskMode";
import type ToolCallDto from "./ToolCallDto";

/**
 * One SSE `data:` payload sent by the questions endpoints. In the agent modes a `session` event comes first;
 * the browser sends its id back in the path of follow-ups and of `DELETE /v1/sessions/{id}`. Its `mode` names the
 * mode the session runs in, so a thread that left the mode to the backend learns which one it got, and
 * its `model` the id of the model that answers. A `tool` event reports one tool call of the agent, between the deltas.
 */
type StreamEventDto =
  | { type: "session"; sessionId: string; mode?: AskMode; model?: string }
  | { type: "delta"; text: string }
  | { type: "tool"; call: ToolCallDto }
  | { type: "done" }
  | { type: "error"; message: string };

export default StreamEventDto;
