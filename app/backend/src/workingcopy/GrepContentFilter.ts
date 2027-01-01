import { basename, resolve } from "node:path";
import type FileSystemInterface from "../files/FileSystemInterface";
import type TrackedPathCheck from "./TrackedPathCheck";

/**
 * Keeps the lines of Grep's text output that come from tracked files. A line starts with its
 * file's path, then `:` or `-` (matches, context lines, counts), or is the path alone (file
 * lists); `--` separates groups. A line is kept only when its longest prefix that names a file is
 * a tracked file, so an untracked `a.ts-1-x` can't pass as a context line of a tracked `a.ts`.
 * Anything else is dropped: the filter fails closed.
 */
export default class GrepContentFilter {
  private static readonly GROUP_SEPARATOR = "--";
  private static readonly MAX_PATH = 4096;
  private static readonly MAX_NAME = 255;
  private readonly _exists = new Map<string, Promise<boolean>>();
  private readonly _tracked = new Map<string, Promise<boolean>>();

  public constructor(
    private readonly _check: TrackedPathCheck,
    private readonly _files: FileSystemInterface,
    private readonly _root: string,
  ) {}

  public async filter(content: string): Promise<string[]> {
    const kept: string[] = [];
    for (const line of content.split("\n")) {
      if (await this.keeps(line)) {
        kept.push(line);
      }
    }

    return kept;
  }

  private async keeps(line: string): Promise<boolean> {
    if (line === GrepContentFilter.GROUP_SEPARATOR) {
      return true;
    }

    const prefixes = this.prefixes(line);
    const index = await this.longestTrackedName(prefixes);
    if (index < 0) {
      return false;
    }

    for (const longer of prefixes.slice(index + 1)) {
      if (await this.exists(longer)) {
        return false;
      }
    }

    const prefix = prefixes[index] ?? "";
    return this.isTrackedFile(prefix);
  }

  /** Every way the line could start with a path, shortest first; only lengths a file name can have. */
  private prefixes(line: string): string[] {
    const prefixes: string[] = [];
    const end = Math.min(line.length, GrepContentFilter.MAX_PATH);
    for (let index = 1; index <= end; index++) {
      const char = line[index];
      if (index === line.length || char === ":" || char === "-") {
        const prefix = line.slice(0, index);
        if (basename(prefix).length <= GrepContentFilter.MAX_NAME) {
          prefixes.push(prefix);
        }
      }
    }

    return prefixes;
  }

  private async longestTrackedName(prefixes: string[]): Promise<number> {
    for (let index = prefixes.length - 1; index >= 0; index--) {
      const prefix = prefixes[index] ?? "";
      if (await this._check.isTrackedName(prefix)) {
        return index;
      }
    }

    return -1;
  }

  private async exists(prefix: string): Promise<boolean> {
    let found = this._exists.get(prefix);
    if (found === undefined) {
      found = this._files.exists(resolve(this._root, prefix));
      this._exists.set(prefix, found);
    }

    return found;
  }

  private async isTrackedFile(prefix: string): Promise<boolean> {
    let tracked = this._tracked.get(prefix);
    if (tracked === undefined) {
      tracked = this._check.isFile(prefix);
      this._tracked.set(prefix, tracked);
    }

    return tracked;
  }
}
