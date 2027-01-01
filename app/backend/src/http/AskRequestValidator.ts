import type AskMode from "@forgejo-ask/shared/AskMode";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type LocalRepoIdPolicy from "./LocalRepoIdPolicy";
import type ModelChoicePolicy from "./ModelChoicePolicy";
import type RepoFieldReader from "./RepoFieldReader";
import type QuestionSubjectReader from "./QuestionSubjectReader";
import type BodyValidatorInterface from "./BodyValidatorInterface";
import type ValidationResultDto from "./ValidationResultDto";

/**
 * Turns an untrusted, parsed JSON body into a `QuestionDto`, or names the first bad field. The
 * result always names its model: the requested one, or the backend's default, and its target: a
 * body without one is a PR question from a client before commit and file questions. Its `repo` is the repository's key
 * (`ForgejoInstances.keyOf`), which holds the page's `origin`.
 */
export default class AskRequestValidator implements BodyValidatorInterface<QuestionDto> {
  private static readonly MAX_QUESTION_LENGTH = 20_000;
  private static readonly MAX_HISTORY_TURNS = 100;

  public constructor(
    private readonly _repos: RepoFieldReader,
    private readonly _localRepoIds: LocalRepoIdPolicy,
    private readonly _modes: AskModeGuard,
    private readonly _allowedModes: readonly AskMode[],
    private readonly _models: ModelChoicePolicy,
    private readonly _subjects: QuestionSubjectReader,
    private readonly _fields: JsonFields,
  ) {}

  public validate(body: unknown): ValidationResultDto {
    if (typeof body !== "object" || body === null) {
      return { valid: false, error: "body must be a JSON object" };
    }

    return this.tryBuild(body);
  }

  private tryBuild(body: object): ValidationResultDto {
    try {
      return this.build(body);
    } catch (error) {
      if (error instanceof InvalidFieldError) {
        return { valid: false, error: error.message };
      }
      throw error;
    }
  }

  private build(body: object): ValidationResultDto {
    const question = this._fields.string(body, "question");
    if (question.trim() === "" || question.length > AskRequestValidator.MAX_QUESTION_LENGTH) {
      throw new InvalidFieldError(`question must be 1 to ${AskRequestValidator.MAX_QUESTION_LENGTH} characters`);
    }

    const subject = this._subjects.read(body);
    this.rejectSessionId(body);
    const mode = this.mode(body);
    const rawModel: unknown = Reflect.get(body, "model");
    const request: QuestionDto = {
      question,
      repo: this._repos.read(body),
      target: subject.target,
      mode,
      model: this._models.resolve(rawModel, mode),
      localRepoId: this.localRepoId(body),
      keepRepoCache: this.optionalBoolean(body, "keepRepoCache"),
      filePath: subject.filePath,
      line: subject.line,
      hunk: subject.hunk,
      diff: subject.diff,
      diffTrimmed: subject.diffTrimmed,
      history: this.history(body),
    };

    return { valid: true, request };
  }

  /** Missing (or `null`) for the backend's default mode. Only the modes the backend allows pass. */
  private mode(body: object): AskMode | undefined {
    const value: unknown = Reflect.get(body, "mode");
    if (value === undefined || value === null) {
      return undefined;
    }

    const mode = this._modes.check(value);
    if (mode === undefined) {
      throw new InvalidFieldError(`mode must be one of ${AskModeGuard.MODES.join(", ")}`);
    }

    if (!this._allowedModes.includes(mode)) {
      throw new InvalidFieldError(`mode ${mode} is not enabled on this backend (FORGEJO_ASK_MODES)`);
    }

    return mode;
  }

  /**
   * The session id belongs in the path. A client that still sends it in the body would otherwise
   * start a new session without noticing.
   */
  private rejectSessionId(body: object): void {
    const value: unknown = Reflect.get(body, "sessionId");
    if (value !== undefined && value !== null) {
      throw new InvalidFieldError("sessionId belongs in the path: POST /v1/sessions/{sessionId}/questions");
    }
  }

  /** Missing (or `null`) to fetch from Forgejo alone. Whether the id still resolves is checked later. */
  private localRepoId(body: object): string | undefined {
    const value: unknown = Reflect.get(body, "localRepoId");
    if (value === undefined || value === null) {
      return undefined;
    }

    if (typeof value !== "string" || !this._localRepoIds.isValid(value)) {
      throw new InvalidFieldError("localRepoId must be an id from GET /v1/repos/{owner}/{name}/capabilities");
    }

    return value;
  }

  /** Missing (or `null`) for no. */
  private optionalBoolean(body: object, name: string): boolean | undefined {
    const value: unknown = Reflect.get(body, name);
    if (value === undefined || value === null) {
      return undefined;
    }

    return this._fields.boolean(body, name);
  }

  private history(body: object): ChatTurnDto[] {
    const value: unknown = Reflect.get(body, "history");
    if (!Array.isArray(value) || value.length > AskRequestValidator.MAX_HISTORY_TURNS) {
      throw new InvalidFieldError(`history must be an array of at most ${AskRequestValidator.MAX_HISTORY_TURNS} turns`);
    }

    if (value.length % 2 !== 0) {
      throw new InvalidFieldError("history must end with an assistant turn");
    }

    const turns: ChatTurnDto[] = [];
    for (const entry of value) {
      const turn = this.turn(entry);
      const expectedRole = turns.length % 2 === 0 ? "user" : "assistant";
      if (turn.role !== expectedRole) {
        throw new InvalidFieldError("history must alternate user and assistant turns, starting with user");
      }
      turns.push(turn);
    }

    return turns;
  }

  private turn(entry: unknown): ChatTurnDto {
    if (typeof entry !== "object" || entry === null || !("role" in entry) || !("text" in entry)) {
      throw new InvalidFieldError("history entries must have role and text");
    }

    const role = entry.role;
    if (role !== "user" && role !== "assistant") {
      throw new InvalidFieldError("history role must be user or assistant");
    }

    const text = entry.text;
    if (typeof text !== "string") {
      throw new InvalidFieldError("history text must be a string");
    }

    return { role, text };
  }
}
