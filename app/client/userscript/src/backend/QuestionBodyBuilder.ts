import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";

/** The JSON body of a question: the question, and for a PR question its target once more as `pr`, `prTitle` and `prDescription`. */
type QuestionBody = QuestionDto & { pr?: number; prTitle?: string; prDescription?: string };

/**
 * Builds the body of `POST /v1/questions`, with the page's origin and the userscript's `protocol` version. A backend from
 * before commit and file questions reads a PR question from `pr`, `prTitle` and `prDescription` and ignores `target`,
 * so a PR question sends both; a newer backend reads `target` and ignores the rest.
 */
export default class QuestionBodyBuilder {
  public constructor(private readonly _origin: string) {}

  public build(question: QuestionDto): string {
    const body: QuestionBody = { ...question, origin: this._origin, protocol: AskProtocol.VERSION };
    const target = question.target;
    if (target.kind === "pr") {
      body.pr = target.pr;
      body.prTitle = target.title;
      body.prDescription = target.description;
    }

    return JSON.stringify(body);
  }
}
