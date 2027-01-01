import type ToolPolicyInterface from "../agent/ToolPolicyInterface";
import type WorkspaceToolGuard from "../agent/WorkspaceToolGuard";
import SearchResultFilter from "./SearchResultFilter";
import type TrackedPathCheck from "./TrackedPathCheck";

/**
 * `working-copy` mode: on top of the workspace guard, only files git tracks may be read, so
 * ignored and untracked files (`.env`, keys, build output) stay private, and `.git/` is always
 * denied. Glob and Grep results are filtered the same way. If filtering fails, the agent gets an
 * empty result instead of the unfiltered one.
 */
export default class WorkingCopyToolPolicy implements ToolPolicyInterface {
  private static readonly UNTRACKED = "Only files git tracks can be read in the working copy; untracked and ignored files stay private.";

  public constructor(
    private readonly _guard: WorkspaceToolGuard,
    private readonly _check: TrackedPathCheck,
    private readonly _results: SearchResultFilter,
    private readonly _root: string,
  ) {}

  public async before(toolName: string, input: unknown): Promise<string | undefined> {
    const reason = await this._guard.check(toolName, input, this._root);
    if (reason !== undefined) {
      return reason;
    }

    const field = toolName === "Read" ? "file_path" : "path";
    const path = typeof input === "object" && input !== null ? Reflect.get(input, field) : undefined;
    if (typeof path !== "string" || path === "") {
      return toolName === "Read" ? WorkingCopyToolPolicy.UNTRACKED : undefined;
    }

    return this.checkPath(toolName, path);
  }

  public async after(toolName: string, input: unknown, output: unknown): Promise<unknown> {
    if (toolName === "Glob") {
      return this.tryGlob(output);
    }

    if (toolName !== "Grep") {
      return undefined;
    }

    // Searching one tracked file prints its lines without a path; `before` already checked the file.
    const path = typeof input === "object" && input !== null ? Reflect.get(input, "path") : undefined;
    if (typeof path === "string" && path !== "" && (await this._check.isFile(path))) {
      return undefined;
    }

    return this.tryGrep(output);
  }

  private async checkPath(toolName: string, path: string): Promise<string | undefined> {
    if (this._check.isInGitFolder(path)) {
      return "Files below .git can't be read.";
    }

    const isFile = await this._check.isFile(path);
    const allowed = isFile || (toolName !== "Read" && (await this._check.isFolder(path)));
    return allowed ? undefined : WorkingCopyToolPolicy.UNTRACKED;
  }

  private async tryGlob(output: unknown): Promise<unknown> {
    try {
      return await this._results.glob(output);
    } catch {
      return SearchResultFilter.EMPTY_GLOB;
    }
  }

  private async tryGrep(output: unknown): Promise<unknown> {
    try {
      return await this._results.grep(output);
    } catch {
      return SearchResultFilter.EMPTY_GREP;
    }
  }
}
