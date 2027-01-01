import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";

/**
 * The parts a PR and a commit question share: which file and line it is about, the hunk and the
 * (trimmed) diff. `whole` names what a question without a file is about ("the whole pull request").
 */
export default class DiffContextFormatter {
  /** `<file>` (unless the question is about the whole PR or commit) and `<target>`. */
  public targetTags(request: AskRequestDto, whole: string): string {
    const target = this.target(request, whole);
    const targetTag = `<target>${target}</target>`;
    return request.filePath === undefined ? targetTag : `<file>${request.filePath}</file>\n${targetTag}`;
  }

  public target(request: AskRequestDto, whole: string): string {
    if (request.filePath === undefined) {
      return whole;
    }

    if (request.line === undefined) {
      return "the whole file";
    }

    const version = request.line.side === "left" ? "old" : "new";
    return `line ${request.line.number} of the ${version} version of the file`;
  }

  /**
   * `<hunk>` when there is one, then `<diff>`. A trimmed diff gets `fileNote` when it was cut to the
   * question's file, or `wholeNote` when a question without a file got the files that fit.
   */
  public hunkAndDiff(request: AskRequestDto, fileNote: string, wholeNote: string): string[] {
    const parts: string[] = [];
    if (request.hunk !== "") {
      parts.push(`<hunk>\n${request.hunk}\n</hunk>`);
    }

    const text = request.filePath === undefined ? wholeNote : fileNote;
    const note = request.diffTrimmed ? ` note="${text}"` : "";
    parts.push(`<diff${note}>\n${request.diff}\n</diff>`);
    return parts;
  }
}
