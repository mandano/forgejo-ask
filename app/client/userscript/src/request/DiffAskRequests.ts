import type AskRequestResultDto from "../app/AskRequestResultDto";
import type AskRequestSourceInterface from "../app/AskRequestSourceInterface";
import type QuestionDto from "../app/QuestionDto";
import type AskRequestBuilder from "./AskRequestBuilder";
import type DiffContextDto from "./DiffContextDto";
import type DiffContextSourceInterface from "./DiffContextSourceInterface";

/** A question on a PR's "Files changed" or a commit page, sent with the diff. */
export default class DiffAskRequests implements AskRequestSourceInterface {
  public static readonly LOAD_FAILED = "Could not load the diff from Forgejo. Reload the page and try again.";

  public constructor(
    private readonly _context: DiffContextSourceInterface,
    private readonly _builder: AskRequestBuilder,
  ) {}

  public async create(question: QuestionDto): Promise<AskRequestResultDto> {
    const context = await this.tryLoad();
    if (context === undefined) {
      return { error: DiffAskRequests.LOAD_FAILED };
    }

    const request = this._builder.build(question, context);
    return { request };
  }

  private async tryLoad(): Promise<DiffContextDto | undefined> {
    try {
      return await this._context.load();
    } catch {
      return undefined;
    }
  }
}
