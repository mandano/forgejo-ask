/** A streamed chunk carried answer content in a shape the backend can't read, so text would be lost. */
export default class UnreadableChatContentError extends Error {
  public constructor() {
    super("The chunk's content has a shape the backend can't read");
    this.name = UnreadableChatContentError.name;
  }
}
