import { isAbsolute, relative, resolve, sep } from "node:path";
import type FileSystemInterface from "../files/FileSystemInterface";

/**
 * Decides whether the agent may run a tool call: only the read-only tools, and only on paths
 * inside the PR worktree. Links are resolved first, so a symlink committed to the PR can't point
 * the agent at files elsewhere on this machine.
 */
export default class WorkspaceToolGuard {
  public static readonly TOOLS = ["Read", "Grep", "Glob"];
  private static readonly PATH_FIELDS = ["file_path", "path"];

  public constructor(private readonly _files: FileSystemInterface) {}

  /** The reason to deny the call, or `undefined` to let it run. */
  public async check(toolName: string, input: unknown, root: string): Promise<string | undefined> {
    if (!WorkspaceToolGuard.TOOLS.includes(toolName)) {
      return `${toolName} is not available; only ${WorkspaceToolGuard.TOOLS.join(", ")} are.`;
    }

    const realRoot = await this._files.realPath(root);
    if (realRoot === undefined) {
      return "The checkout is missing.";
    }

    if (this.hasEscapingPattern(toolName, input)) {
      return "Glob patterns must stay inside the checkout.";
    }

    const paths = this.paths(input);
    for (const path of paths) {
      const inside = await this.isInside(path, root, realRoot);
      if (!inside) {
        return "Only files inside the checkout can be read.";
      }
    }

    return undefined;
  }

  /** A Glob pattern is a path too: `../**` or `/etc/*` would list files outside the root. */
  private hasEscapingPattern(toolName: string, input: unknown): boolean {
    if (toolName !== "Glob" || typeof input !== "object" || input === null) {
      return false;
    }

    const pattern: unknown = Reflect.get(input, "pattern");
    if (typeof pattern !== "string") {
      return false;
    }

    const segments = pattern.split(/[\\/]/);
    return isAbsolute(pattern) || pattern.startsWith("~") || segments.includes("..");
  }

  private paths(input: unknown): string[] {
    if (typeof input !== "object" || input === null) {
      return [];
    }

    const paths: string[] = [];
    for (const field of WorkspaceToolGuard.PATH_FIELDS) {
      const value: unknown = Reflect.get(input, field);
      if (typeof value === "string" && value !== "") {
        paths.push(value);
      }
    }

    return paths;
  }

  private async isInside(path: string, root: string, realRoot: string): Promise<boolean> {
    const absolute = resolve(root, path);
    const real = await this._files.realPath(absolute);
    const target = real ?? absolute;
    const base = real === undefined ? root : realRoot;
    const rest = relative(base, target);
    return rest === "" || (rest !== ".." && !rest.startsWith(`..${sep}`) && !isAbsolute(rest));
  }
}
