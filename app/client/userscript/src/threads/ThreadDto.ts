import type AskMode from "@forgejo-ask/shared/AskMode";
import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type LineContentDto from "./LineContentDto";
import type ThreadTurnDto from "./ThreadTurnDto";

/** A thread as stored in `localStorage`. `turns` alternate user/assistant and are always complete pairs. */
type ThreadDto = {
  /** Missing for a question about the whole PR; `line` is then missing too. */
  filePath?: string;
  /** Missing for a question about the whole file or PR. */
  line?: LineAnchorDto;
  turns: ThreadTurnDto[];
  updatedAt: string;
  /** The backend's agent session of this thread; missing in `diff` mode and before the first answer. */
  sessionId?: string;
  /** What the agent may see; set with the first answer and kept for every follow-up. */
  mode?: AskMode;
  /** The id of the backend's model that answers; set with the first answer and kept for every follow-up. Missing for older threads, which use the backend's default. */
  model?: string;
  /** A line thread's line as the diff showed it at the first answer; missing for older threads and lines outside every hunk. */
  content?: LineContentDto;
  /** A line thread whose line is no longer in the diff. It keeps its old `line` and is stored under an orphan key. */
  orphaned?: boolean;
};

export default ThreadDto;
