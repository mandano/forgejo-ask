import type QuestionDto from "./QuestionDto";

/**
 * A question with the thread's agent session, as the core on both sides uses it. On the wire the
 * session id is in the path (`POST /v1/sessions/{sessionId}/questions`) and the rest is the body.
 */
type AskRequestDto = QuestionDto & {
  /**
   * The agent session of this thread, from the `session` event of an earlier answer. Missing for a
   * thread's first question. The `diff` mode ignores it.
   */
  sessionId?: string;
};

export default AskRequestDto;
