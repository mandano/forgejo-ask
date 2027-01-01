import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import type FileTextDto from "@forgejo-ask/shared/FileTextDto";
import type TargetContextFormatterInterface from "./TargetContextFormatterInterface";

/**
 * Writes the context of a question about a file view (ref, commit, file, target and the file's
 * text, when it was sent) as tagged text. A file view has one version of the file, so a line is
 * just "line N of the file".
 */
export default class FileContextFormatter implements TargetContextFormatterInterface<FileTargetDto> {
  public context(request: AskRequestDto, target: FileTargetDto): string {
    const parts = [
      `<ref kind="${target.refKind}">${target.ref}</ref>`,
      `<commit>${target.sha}</commit>`,
      this.targetTags(request),
    ];
    if (target.text !== undefined) {
      parts.push(this.content(target.text));
    }

    return parts.join("\n");
  }

  public targetTags(request: AskRequestDto): string {
    const target = request.line === undefined ? "the whole file" : `line ${request.line.number} of the file`;
    return `<file>${request.filePath ?? ""}</file>\n<target>${target}</target>`;
  }

  private content(text: FileTextDto): string {
    const note = text.trimmed ? ` note="${this.trimNote(text)}"` : "";
    return `<file_content first_line="${text.firstLine}"${note}>\n${text.text}\n</file_content>`;
  }

  private trimNote(text: FileTextDto): string {
    const body = text.text.endsWith("\n") ? text.text.slice(0, -1) : text.text;
    const count = body.split("\n").length;
    const lastLine = text.firstLine + count - 1;
    return `The file was too large; only lines ${text.firstLine} to ${lastLine} are included.`;
  }
}
