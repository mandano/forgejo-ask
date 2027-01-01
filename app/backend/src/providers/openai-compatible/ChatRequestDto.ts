import type ModelEffort from "../../models/ModelEffort";
import type ChatMessageDto from "./ChatMessageDto";

/** A streamed Chat Completions request, free of SDK types. */
type ChatRequestDto = {
  model: string;
  messages: ChatMessageDto[];
  /** Sent as `reasoning_effort`; `undefined` sends none. */
  reasoningEffort: ModelEffort | undefined;
  /** Sent as `store`; `undefined` sends none, for servers that don't know the field. */
  store: boolean | undefined;
};

export default ChatRequestDto;
