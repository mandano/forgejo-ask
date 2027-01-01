/** One message of a Chat Completions request. */
type ChatMessageDto = {
  role: "system" | "user" | "assistant";
  content: string;
};

export default ChatMessageDto;
