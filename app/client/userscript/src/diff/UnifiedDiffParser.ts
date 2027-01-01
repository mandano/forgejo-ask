import type DiffFileDto from "./DiffFileDto";
import type DiffHunkDto from "./DiffHunkDto";

/** Splits the output of `pulls/{n}.diff` (git's unified diff) into files and hunks. */
export default class UnifiedDiffParser {
  private static readonly FILE_START = "diff --git ";
  private static readonly HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

  public parse(diff: string): DiffFileDto[] {
    const sections = this.sections(diff);
    const files: DiffFileDto[] = [];
    for (const section of sections) {
      const file = this.file(section);
      files.push(file);
    }

    return files;
  }

  private sections(diff: string): string[][] {
    const sections: string[][] = [];
    let current: string[] | undefined;

    for (const line of diff.split("\n")) {
      if (line.startsWith(UnifiedDiffParser.FILE_START)) {
        current = [];
        sections.push(current);
      }
      current?.push(line);
    }

    return sections;
  }

  private file(lines: string[]): DiffFileDto {
    const paths = this.headerPaths(lines[0] ?? "");
    let oldPath = paths.oldPath;
    let newPath = paths.newPath;
    const hunkSections: string[][] = [];

    for (const line of lines) {
      const current = hunkSections.at(-1);
      if (UnifiedDiffParser.HUNK_HEADER.test(line)) {
        hunkSections.push([line]);
      } else if (current !== undefined) {
        current.push(line);
      } else if (line.startsWith("--- ")) {
        oldPath = this.markerPath(line, "a/");
      } else if (line.startsWith("+++ ")) {
        newPath = this.markerPath(line, "b/");
      }
    }

    const hunks: DiffHunkDto[] = [];
    for (const section of hunkSections) {
      const hunk = this.hunk(section);
      hunks.push(hunk);
    }

    const text = this.join(lines);
    return { oldPath, newPath, text, hunks };
  }

  private hunk(lines: string[]): DiffHunkDto {
    const match = UnifiedDiffParser.HUNK_HEADER.exec(lines[0] ?? "");
    const text = this.join(lines);

    return {
      oldStart: Number(match?.[1] ?? 0),
      oldCount: Number(match?.[2] ?? 1),
      newStart: Number(match?.[3] ?? 0),
      newCount: Number(match?.[4] ?? 1),
      text,
    };
  }

  private join(lines: string[]): string {
    return lines.join("\n").replace(/\n+$/, "");
  }

  /** Paths from `diff --git a/x b/y`; ambiguous when a path contains " b/", so `---`/`+++` win. */
  private headerPaths(header: string): { oldPath: string | undefined; newPath: string | undefined } {
    const rest = header.slice(UnifiedDiffParser.FILE_START.length);
    const separator = rest.indexOf(" b/");
    if (!rest.startsWith("a/") || separator === -1) {
      return { oldPath: undefined, newPath: undefined };
    }

    return { oldPath: rest.slice(2, separator), newPath: rest.slice(separator + 3) };
  }

  private markerPath(line: string, prefix: string): string | undefined {
    const path = line.slice(4).replace(/\t.*$/, "");
    if (path === "/dev/null") {
      return undefined;
    }

    return path.startsWith(prefix) ? path.slice(prefix.length) : path;
  }
}
