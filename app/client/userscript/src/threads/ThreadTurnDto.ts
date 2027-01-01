import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";

/** A turn as the thread keeps it. The tool calls are for the user only and never go back to the backend. */
type ThreadTurnDto = ChatTurnDto & {
  /** What the agent read and searched for this answer; missing for a question and in `diff` mode. */
  tools?: ToolCallDto[];
};

export default ThreadTurnDto;
