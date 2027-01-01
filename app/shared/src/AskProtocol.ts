import PathTemplate from "./PathTemplate";

/** Constants both sides of the `/v1` API must agree on. */
export default class AskProtocol {
  /**
   * The wire protocol version, sent first in every questions stream (`ProtocolEventDto`). Raise it only for a
   * change an older counterpart can't handle, such as a removed or renamed field or event, or a field whose
   * meaning changes. An added optional field or event keeps the version: both sides ignore what they don't know.
   */
  public static readonly VERSION = 1;
  /** `POST`: a thread's first question, or a follow-up without an agent session. Answers SSE. */
  public static readonly QUESTIONS_PATH = new PathTemplate("/v1/questions");
  /** `POST`: a follow-up in an agent session. Answers SSE. */
  public static readonly SESSION_QUESTIONS_PATH = new PathTemplate("/v1/sessions/:sessionId/questions");
  /** `DELETE`: deletes an agent session and its backend data. Answers 204, also for a session it doesn't know. */
  public static readonly SESSION_PATH = new PathTemplate("/v1/sessions/:sessionId");
  /** `GET`: answers a `CapabilitiesDto` for the repository. */
  public static readonly CAPABILITIES_PATH = new PathTemplate("/v1/repos/:owner/:name/capabilities");
  /** `DELETE`: deletes the repository's cached clone unless an open session reads it. Answers a `CacheClearResultDto`. */
  public static readonly REPO_CACHE_PATH = new PathTemplate("/v1/repos/:owner/:name/cache");
  /** `DELETE`: deletes every cached clone that no open session reads. Answers a `CacheClearResultDto`. */
  public static readonly CACHE_PATH = new PathTemplate("/v1/cache");
  /**
   * Query parameter of the repository routes: the origin of the page (`QuestionDto.origin`). It isn't a header,
   * which would fail the CORS preflight of an older backend; an older backend ignores the query.
   */
  public static readonly ORIGIN_PARAM = "origin";
  public static readonly SECRET_HEADER = "x-forgejo-ask-secret";
  public static readonly DEFAULT_PORT = 8787;
}
