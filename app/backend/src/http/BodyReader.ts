import BodyTooLargeError from "./BodyTooLargeError";

/** Collects a request body as UTF-8 text and stops at a size limit. */
export default class BodyReader {
  public constructor(private readonly _maxBytes: number) {}

  public async read(body: AsyncIterable<Buffer | string>): Promise<string> {
    const chunks: Buffer[] = [];
    let size = 0;

    for await (const chunk of body) {
      const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      size += buffer.length;
      if (size > this._maxBytes) {
        throw new BodyTooLargeError(this._maxBytes);
      }
      chunks.push(buffer);
    }

    const all = Buffer.concat(chunks);
    return all.toString("utf8");
  }
}
