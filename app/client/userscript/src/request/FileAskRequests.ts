import type AskRequestResultDto from "../app/AskRequestResultDto";
import type AskRequestSourceInterface from "../app/AskRequestSourceInterface";
import type QuestionDto from "../app/QuestionDto";
import type FileAskRequestBuilder from "./FileAskRequestBuilder";
import type FileContentLoader from "./FileContentLoader";

/**
 * A question on a file view. The `diff` mode sends the file's text, so it can't answer about a file
 * that isn't text or is too large; the agent modes read the file from the repository and send none.
 * A question without a mode goes to the backend's default, which may be `diff`, so it sends the text too.
 */
export default class FileAskRequests implements AskRequestSourceInterface {
  public static readonly LOAD_FAILED = "Could not load the file from Forgejo. Reload the page and try again.";
  public static readonly NOT_SENDABLE =
    "This file is too large to send, or not text. Pick checkout as the mode: the agent then reads the file from the repository.";

  public constructor(
    private readonly _loader: FileContentLoader,
    private readonly _builder: FileAskRequestBuilder,
  ) {}

  public async create(question: QuestionDto): Promise<AskRequestResultDto> {
    if (question.mode === "checkout" || question.mode === "working-copy") {
      const request = this._builder.build(question, undefined);
      return { request };
    }

    const text = await this.tryLoad();
    if (text === false) {
      return { error: FileAskRequests.LOAD_FAILED };
    }

    if (text === undefined) {
      return { error: FileAskRequests.NOT_SENDABLE };
    }

    const request = this._builder.build(question, text);
    return { request };
  }

  /** `false` when the file couldn't be loaded; nothing when it was, but can't be sent. */
  private async tryLoad(): Promise<string | undefined | false> {
    try {
      return await this._loader.load();
    } catch {
      return false;
    }
  }
}
