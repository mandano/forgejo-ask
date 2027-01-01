import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";

/**
 * The texts of the audit log. Of a question they name the target and count the characters of
 * everything else. Names that come from the browser or the agent are quoted as JSON, so a line
 * break in one can't fake a log line.
 */
export default class AuditLineFormatter {
  /** `mode diff, model opus, repo "https://codeberg.org/demo/app", PR 1, file "src/a.ts", line 3 (right)`. */
  public target(request: AskRequestDto, mode: AskMode): string {
    const repo = this.quote(request.repo);
    const target = this.targetName(request.target);
    const parts = [`mode ${mode}`, `model ${request.model ?? "(default)"}`, `repo ${repo}`, target];
    if (request.filePath !== undefined) {
      const file = this.quote(request.filePath);
      parts.push(`file ${file}`);
    }
    if (request.line !== undefined) {
      parts.push(`line ${request.line.number} (${request.line.side})`);
    }

    return parts.join(", ");
  }

  /** How many characters of each part the browser sent. */
  public sizes(request: AskRequestDto): string {
    let history = 0;
    for (const turn of request.history) {
      history += turn.text.length;
    }

    const targetSize = this.targetSize(request.target);
    const trimmed = request.diffTrimmed ? " (trimmed)" : "";
    const parts = [
      `question ${request.question.length}`,
      `history ${history} in ${request.history.length} turns`,
      targetSize,
      `hunk ${request.hunk.length}`,
      `diff ${request.diff.length}${trimmed}`,
    ];
    return `characters received: ${parts.join(", ")}`;
  }

  /** `allowed Grep "Greeter" in "src"` or `denied Read "../.env"`. */
  public toolCall(call: ToolCallDto): string {
    const decision = call.denied === true ? "denied" : "allowed";
    const target = this.quote(call.target);
    if (call.within === undefined) {
      return `${decision} ${call.name} ${target}`;
    }

    const within = this.quote(call.within);
    return `${decision} ${call.name} ${target} in ${within}`;
  }

  private targetName(target: TargetDto): string {
    if (target.kind === "pr") {
      return `PR ${target.pr}`;
    }

    if (target.kind === "commit") {
      return `commit ${target.sha}`;
    }

    const ref = this.quote(target.ref);
    return `${target.refKind} ${ref} at ${target.sha}`;
  }

  private targetSize(target: TargetDto): string {
    if (target.kind === "pr") {
      return `title and description ${target.title.length + target.description.length}`;
    }

    if (target.kind === "commit") {
      return `commit message ${target.title.length + target.message.length}`;
    }

    if (target.text === undefined) {
      return "file text 0";
    }

    const trimmed = target.text.trimmed ? " (trimmed)" : "";
    return `file text ${target.text.text.length}${trimmed}`;
  }

  private quote(text: string): string {
    return JSON.stringify(text);
  }
}
