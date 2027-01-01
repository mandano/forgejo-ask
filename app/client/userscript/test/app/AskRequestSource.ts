import type AskRequestResultDto from "../../src/app/AskRequestResultDto";
import type AskRequestSourceInterface from "../../src/app/AskRequestSourceInterface";
import type QuestionDto from "../../src/app/QuestionDto";

/** Answers every question with a fixed result and records the questions; with `fail` set, it throws that instead. */
export default class AskRequestSource implements AskRequestSourceInterface {
  public readonly questions: QuestionDto[] = [];
  public fail: Error | undefined;

  public constructor(private readonly _result: AskRequestResultDto) {}

  public async create(question: QuestionDto): Promise<AskRequestResultDto> {
    this.questions.push(question);
    if (this.fail !== undefined) {
      throw this.fail;
    }

    return this._result;
  }
}
