import { isAbsolute, join, relative } from "node:path";
import type FileSystemInterface from "../files/FileSystemInterface";
import type LocalFolderDto from "./LocalFolderDto";

/**
 * Finds folders that contain `.git`, one or two levels below each root. It skips hidden folders
 * and `node_modules`, doesn't look inside a repository it found, and ignores links that lead out
 * of their root. Folders it may not read are skipped. It only lists folders and reads nothing else.
 */
export default class LocalRepoScanner {
  private static readonly MAX_DEPTH = 2;
  private static readonly SKIPPED = new Set(["node_modules"]);

  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _roots: readonly string[],
  ) {}

  public async scan(): Promise<LocalFolderDto[]> {
    const found = new Map<string, LocalFolderDto>();
    for (const root of this._roots) {
      const realRoot = await this.tryRealPath(root);
      if (realRoot !== undefined) {
        await this.visit(realRoot, realRoot, 1, found);
      }
    }

    return [...found.values()];
  }

  private async visit(root: string, folder: string, depth: number, found: Map<string, LocalFolderDto>): Promise<void> {
    const names = await this.tryList(folder);
    names.sort();
    for (const name of names) {
      const child = await this.candidate(root, folder, name);
      if (child === undefined || found.has(child)) {
        continue;
      }

      if (await this.tryIsRepository(child)) {
        found.set(child, { path: child, label: relative(root, child) });
      } else if (depth < LocalRepoScanner.MAX_DEPTH) {
        await this.visit(root, child, depth + 1, found);
      }
    }
  }

  /** The real path of an entry worth looking at, or `undefined`. */
  private async candidate(root: string, folder: string, name: string): Promise<string | undefined> {
    if (name.startsWith(".") || LocalRepoScanner.SKIPPED.has(name)) {
      return undefined;
    }

    const path = join(folder, name);
    const real = await this.tryRealPath(path);
    return real !== undefined && this.isInside(root, real) ? real : undefined;
  }

  private isInside(root: string, path: string): boolean {
    const rest = relative(root, path);
    return rest !== "" && !rest.startsWith("..") && !isAbsolute(rest);
  }

  private async tryList(folder: string): Promise<string[]> {
    try {
      return await this._files.list(folder);
    } catch {
      return [];
    }
  }

  private async tryRealPath(path: string): Promise<string | undefined> {
    try {
      return await this._files.realPath(path);
    } catch {
      return undefined;
    }
  }

  private async tryIsRepository(folder: string): Promise<boolean> {
    try {
      return await this._files.exists(join(folder, ".git"));
    } catch {
      return false;
    }
  }
}
