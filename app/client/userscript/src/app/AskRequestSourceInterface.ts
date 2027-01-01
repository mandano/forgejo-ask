import type AskRequestResultDto from "./AskRequestResultDto";
import type QuestionDto from "./QuestionDto";

/** Turns a settled question into the request for the backend, with what the page's kind sends along. */
export default interface AskRequestSourceInterface {
  create(question: QuestionDto): Promise<AskRequestResultDto>;
}
