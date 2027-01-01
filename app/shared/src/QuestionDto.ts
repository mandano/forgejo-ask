import type AskMode from "./AskMode";
import type ChatTurnDto from "./ChatTurnDto";
import type LineAnchorDto from "./LineAnchorDto";
import type TargetDto from "./TargetDto";

/**
 * Body of `POST /v1/questions` and `POST /v1/sessions/{sessionId}/questions`. The browser keeps the
 * conversation, so `history` carries every earlier turn of the thread. The session id is in the path only.
 */
type QuestionDto = {
  /**
   * The client's wire protocol version (`AskProtocol.VERSION`). The backend answers `400` when it differs
   * from its own. Missing (or JSON `null`) from a client before this field, which counts as version 1.
   * It is a body field, not a header: a new header would fail the CORS preflight of an older backend.
   */
  protocol?: number;
  question: string;
  /**
   * The origin of the page (`https://codeberg.org`), which says what Forgejo instance `repo` is on. The backend
   * answers `400` for one it doesn't serve. Missing (or JSON `null`) from an older client, which works
   * as long as the backend serves a single instance.
   */
  origin?: string;
  /** `owner/name` of the repository on the Forgejo instance. */
  repo: string;
  /**
   * What the question is about: a pull request, a commit or a file view. A body without `target` is
   * read as a PR question from a client before commit and file questions, which sent `pr`, `prTitle` and
   * `prDescription` instead; clients may keep sending those next to a PR target, for older backends.
   */
  target: TargetDto;
  /**
   * What the agent may see. Missing for the backend's default mode, which a thread's first
   * question may use; a thread then keeps the mode it started with. JSON `null` is accepted too.
   */
  mode?: AskMode;
  /**
   * The id of one of the backend's models, from `GET /v1/repos/{owner}/{name}/capabilities`. Missing
   * (or JSON `null`) for the backend's default model. The model must list the question's mode, and an
   * agent session's follow-up must use the model the session started with.
   */
  model?: string;
  /**
   * A local clone from `GET /v1/repos/{owner}/{name}/capabilities` whose git objects the `checkout`
   * mode may borrow for a new session's fetch. Missing (or JSON `null`) to fetch everything from
   * Forgejo. An id the backend no longer finds falls back to that too; the other modes and follow-ups ignore it.
   */
  localRepoId?: string;
  /**
   * Whether the `checkout` mode keeps the repository's cached clone after the last thread on it is
   * resolved, until it expires or is cleared. A new session's question sets it for the repository,
   * so the latest choice wins; missing (or JSON `null`) means no. The other modes and follow-ups ignore it.
   */
  keepRepoCache?: boolean;
  /**
   * Missing for a question about the whole PR or commit; `line` is then missing too. Required for a
   * file target. JSON `null` is accepted too.
   */
  filePath?: string;
  /** Missing for a question about the whole file, commit or PR. Always `right` for a file target. JSON `null` is accepted too. */
  line?: LineAnchorDto;
  /** The hunk that contains the line; empty for a file, commit or PR question, and for a file target. */
  hunk: string;
  /**
   * The PR or commit diff, possibly cut down to the current file, or for a whole-PR or whole-commit
   * question to the files that fit. Empty for a file target, which sends the file's text in the target instead.
   */
  diff: string;
  diffTrimmed: boolean;
  history: ChatTurnDto[];
};

export default QuestionDto;
