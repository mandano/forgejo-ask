/** What the answerer needs of one streamed Chat Completions chunk: its first choice. */
type ChatChunkDto = {
  /** The new answer text; `undefined` for a chunk without any. */
  text: string | undefined;
  /** For example `stop`, `length` or `content_filter`; `undefined` until the last chunk. */
  finishReason: string | undefined;
};

export default ChatChunkDto;
