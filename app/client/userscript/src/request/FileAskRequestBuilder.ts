import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import type QuestionDto from "../app/QuestionDto";
import type FileLocationDto from "../forgejo/FileLocationDto";

/**
 * Builds the question of a file view: the file at the page's commit, a line of it or the whole file,
 * and the file's text when there is one to send. A file view has no diff and no hunk.
 */
export default class FileAskRequestBuilder {
  public constructor(private readonly _location: FileLocationDto) {}

  public build(question: QuestionDto, text: string | undefined): AskRequestDto {
    // An orphaned thread's line number now points at other code: ask about the file instead.
    const line = question.target.orphaned === true ? undefined : question.target.line;
    const target: FileTargetDto = { kind: "file", refKind: this._location.refKind, ref: this._location.ref, sha: this._location.sha };
    if (text !== undefined) {
      target.text = { text, firstLine: 1, trimmed: false };
    }

    return {
      question: question.question,
      repo: `${this._location.owner}/${this._location.repo}`,
      target,
      mode: question.mode,
      model: question.model,
      sessionId: question.sessionId,
      localRepoId: question.localRepoId,
      keepRepoCache: question.keepRepoCache,
      filePath: this._location.path,
      line,
      hunk: "",
      diff: "",
      diffTrimmed: false,
      history: question.history,
    };
  }
}
