import type AskMode from "@forgejo-ask/shared/AskMode";
import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type AskTargetDto from "../request/AskTargetDto";

/** One question of a thread, with what the thread already knows. */
type QuestionDto = {
  target: AskTargetDto;
  question: string;
  /** The completed turns before this question. */
  history: ChatTurnDto[];
  /** The agent session to resume; missing for a thread's first question. */
  sessionId?: string;
  /** The thread's mode; missing until it is picked or settled by the settings, then the backend's default applies. */
  mode?: AskMode;
  /** The thread's model, or its pick before the first answer; settled by `QuestionSettler`. Missing for the backend's default. */
  model?: string;
  /** The local clone a new `checkout` session borrows objects from; set by `QuestionSettler`. */
  localRepoId?: string;
  /** Whether a new `checkout` session keeps the repository's clone after resolve; set by `QuestionSettler`. */
  keepRepoCache?: boolean;
};

export default QuestionDto;
