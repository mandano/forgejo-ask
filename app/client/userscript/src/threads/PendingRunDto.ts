import type AskMode from "@forgejo-ask/shared/AskMode";

/** What a running answer settled or the backend announced; committed to the thread only once the answer completes. */
type PendingRunDto = {
  /** The backend session of the running answer. */
  sessionId?: string;
  /** The mode the backend runs the session in. */
  mode?: AskMode;
  /** The model the question was sent with, or the one the backend announced. */
  model?: string;
};

export default PendingRunDto;
