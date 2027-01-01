import { isAbsolute, relative, resolve, sep } from "node:path";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import type FileSystemInterface from "../files/FileSystemInterface";

/**
 * Describes a tool call for the user: the tool and the path or pattern it was called with. Paths
 * inside the run's folder are made relative to it, so the browser never learns where the folder is;
 * a path outside it stays as the agent wrote it, since that attempt is what the user should see.
 */
export default class ToolCallDescriber {
  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _calls: ToolCallGuard,
  ) {}

  /** `undefined` for a tool the agent doesn't have. */
  public async describe(toolName: string, input: unknown, root: string): Promise<ToolCallDto | undefined> {
    const name = this._calls.name(toolName);
    if (name === undefined) {
      return undefined;
    }

    // The agent may name files by the folder's real path, if the configured one goes through a link.
    const realRoot = await this._files.realPath(root);
    const roots = realRoot === undefined ? [root] : [root, realRoot];
    if (name === "Read") {
      const file = this.field(input, "file_path") ?? "";
      const target = this.path(file, roots);
      return { name, target };
    }

    const target = this.field(input, "pattern") ?? "";
    const call: ToolCallDto = { name, target };
    const within = this.field(input, "path");
    if (within !== undefined) {
      call.within = this.path(within, roots);
    }

    return call;
  }

  /** A non-empty string field of the tool's input. */
  private field(input: unknown, key: string): string | undefined {
    if (typeof input !== "object" || input === null) {
      return undefined;
    }

    const value: unknown = Reflect.get(input, key);
    return typeof value === "string" && value !== "" ? value : undefined;
  }

  private path(path: string, roots: string[]): string {
    if (path === "") {
      return "";
    }

    for (const root of roots) {
      const absolute = resolve(root, path);
      const rest = relative(root, absolute);
      if (rest === "") {
        return ".";
      }

      if (rest !== ".." && !rest.startsWith(`..${sep}`) && !isAbsolute(rest)) {
        return rest;
      }
    }

    return path;
  }
}
