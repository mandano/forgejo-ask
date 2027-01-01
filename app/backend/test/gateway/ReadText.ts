import type { Readable } from "node:stream";

/** Everything a stream sends until it ends, as text. */
export default class ReadText {
  public async run(stream: Readable): Promise<string> {
    let text = "";
    for await (const chunk of stream) {
      text += `${chunk}`;
    }

    return text;
  }
}
