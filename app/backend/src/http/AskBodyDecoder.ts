import type BodyReader from "./BodyReader";
import BodyTooLargeError from "./BodyTooLargeError";
import type BodyValidatorInterface from "./BodyValidatorInterface";
import type DecodeResultDto from "./DecodeResultDto";
import type JsonParser from "./JsonParser";

/** Reads, parses and validates a JSON request body (a question to `POST /v1/questions` or `POST /v1/sessions/{sessionId}/questions`). */
export default class AskBodyDecoder<T> {
  public constructor(
    private readonly _reader: BodyReader,
    private readonly _parser: JsonParser,
    private readonly _validator: BodyValidatorInterface<T>,
  ) {}

  public async decode(body: AsyncIterable<Buffer | string>): Promise<DecodeResultDto<T>> {
    const text = await this.tryRead(body);
    if (text === undefined) {
      return { valid: false, status: 413, error: "request body is too large" };
    }

    const json = this._parser.parse(text);
    const result = this._validator.validate(json);
    if (!result.valid) {
      return { valid: false, status: 400, error: result.error };
    }

    return result;
  }

  private async tryRead(body: AsyncIterable<Buffer | string>): Promise<string | undefined> {
    try {
      return await this._reader.read(body);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return undefined;
      }
      throw error;
    }
  }
}
