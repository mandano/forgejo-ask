import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type QuestionDto from "../app/QuestionDto";
import type DiffFileDto from "../diff/DiffFileDto";
import type DiffFileFinder from "../diff/DiffFileFinder";
import type DiffTrimmer from "../diff/DiffTrimmer";
import type HunkLocator from "../diff/HunkLocator";
import type PrDiffTrimmer from "../diff/PrDiffTrimmer";
import type TrimmedDiffDto from "../diff/TrimmedDiffDto";
import type RepoLocationDto from "../forgejo/RepoLocationDto";
import type AskTargetDto from "./AskTargetDto";
import type DiffContextDto from "./DiffContextDto";

/** Builds the question for `POST /v1/questions` (or a session's questions): question, repository, the PR or commit with its text, file and line, surrounding hunk, (trimmed) diff and session. */
export default class AskRequestBuilder {
  public constructor(
    private readonly _finder: DiffFileFinder,
    private readonly _hunks: HunkLocator,
    private readonly _trimmer: DiffTrimmer,
    private readonly _prTrimmer: PrDiffTrimmer,
    private readonly _location: RepoLocationDto,
  ) {}

  public build(question: QuestionDto, context: DiffContextDto): AskRequestDto {
    const target = question.target;
    // An orphaned thread's line number now points at other code: ask about its file instead.
    const line = target.orphaned === true ? undefined : target.line;
    const file = target.filePath === undefined ? undefined : this._finder.find(context.files, target.filePath);
    const hunk = file !== undefined && line !== undefined ? this._hunks.find(file, line) : "";
    const trimmed = this.trim(target, file, context);

    return {
      question: question.question,
      repo: `${this._location.owner}/${this._location.repo}`,
      target: context.target,
      mode: question.mode,
      model: question.model,
      sessionId: question.sessionId,
      localRepoId: question.localRepoId,
      keepRepoCache: question.keepRepoCache,
      filePath: target.filePath,
      line,
      hunk,
      diff: trimmed.diff,
      diffTrimmed: trimmed.trimmed,
      history: question.history,
    };
  }

  private trim(target: AskTargetDto, file: DiffFileDto | undefined, context: DiffContextDto): TrimmedDiffDto {
    if (target.filePath === undefined) {
      return this._prTrimmer.trim(context.rawDiff, context.files);
    }

    return this._trimmer.trim(context.rawDiff, file);
  }
}
