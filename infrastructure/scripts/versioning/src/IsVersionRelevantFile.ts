/**
 * Only a workspace's `src/`, its own `package.json` and its `build.ts` count as a change. Tests,
 * Markdown and dependency folders inside `src/` don't. Takes the path relative to the workspace.
 *
 * `build.ts` counts although it lies outside `src/`: the userscript's build
 * writes its metadata block, and the extension builds will write their manifests.
 *
 * Keep in sync with `changedFilePatterns` in `.changeset/config.json`, which applies the same
 * rule to `changeset add` and `changeset status`.
 */
export default class IsVersionRelevantFile {
  private static readonly RELEVANT_FILES = ["package.json", "build.ts"];
  private static readonly EXCLUDED_SUFFIXES = [".test.ts", ".test.integration.ts", ".md"];
  private static readonly EXCLUDED_SEGMENTS = ["test", "node_modules"];

  public run(pathInWorkspace: string): boolean {
    if (IsVersionRelevantFile.RELEVANT_FILES.includes(pathInWorkspace)) {
      return true;
    }

    if (!pathInWorkspace.startsWith("src/") || this.hasExcludedSegment(pathInWorkspace)) {
      return false;
    }

    return !this.hasExcludedSuffix(pathInWorkspace);
  }

  private hasExcludedSegment(pathInWorkspace: string): boolean {
    const segments = pathInWorkspace.split("/");
    return IsVersionRelevantFile.EXCLUDED_SEGMENTS.some(function (segment) {
      return segments.includes(segment);
    });
  }

  private hasExcludedSuffix(pathInWorkspace: string): boolean {
    return IsVersionRelevantFile.EXCLUDED_SUFFIXES.some(function (suffix) {
      return pathInWorkspace.endsWith(suffix);
    });
  }
}
