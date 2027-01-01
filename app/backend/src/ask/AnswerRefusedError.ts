export default class AnswerRefusedError extends Error {
  public constructor() {
    super("The model declined to answer this question.");
  }
}
