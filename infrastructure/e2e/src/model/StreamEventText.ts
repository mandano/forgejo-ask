/** Writes one server-sent event of a streamed Messages API message, a complete `event:`/`data:` block. */
export default class StreamEventText {
  public format(type: string, data: object): string {
    const payload = JSON.stringify({ type, ...data });
    return `event: ${type}\ndata: ${payload}\n\n`;
  }
}
