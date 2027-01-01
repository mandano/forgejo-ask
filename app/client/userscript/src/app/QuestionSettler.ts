import type QuestionDto from "./QuestionDto";
import type ThreadModels from "./ThreadModels";
import type ThreadModes from "./ThreadModes";

/**
 * Settles what a question is sent with: its mode, its model, the local clone a new checkout
 * session borrows from or a working-copy session reads, and whether a new session keeps the
 * repository's clone. Runs before the answer starts, so the thread can store the model it used.
 */
export default class QuestionSettler {
  public constructor(
    private readonly _modes: ThreadModes,
    private readonly _models: ThreadModels,
  ) {}

  /**
   * A follow-up's session already knows its clone. Only a working-copy follow-up sends it again:
   * if the backend lost the session record, the clone id is all it has to find the folder. Only a
   * new session tells the backend whether to keep the repository's clone.
   */
  public settle(question: QuestionDto): QuestionDto {
    const mode = this._modes.modeFor(question.mode);
    // Stored turns are complete pairs, so any history means the thread has an answer and keeps its model.
    const hasAnswer = question.history.length > 0;
    const model = this._models.modelFor(question.model, hasAnswer, mode);
    const settled: QuestionDto = { ...question, mode, model };
    if (question.sessionId === undefined || mode === "working-copy") {
      settled.localRepoId = this._modes.localRepoFor(mode);
    }

    if (question.sessionId === undefined && this._modes.keepsRepoCache(mode)) {
      settled.keepRepoCache = true;
    }

    return settled;
  }
}
