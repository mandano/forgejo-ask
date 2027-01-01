import { mkdir, readdir, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type FileSystemInterface from "./FileSystemInterface";

/** `FileSystemInterface` on `node:fs`. Files are written readable by the owner only. */
export default class NodeFileSystem implements FileSystemInterface {
  public async exists(path: string): Promise<boolean> {
    const found = await this.tryStat(path);
    return found;
  }

  public async readText(path: string): Promise<string | undefined> {
    const text = await this.tryRead(path);
    return text;
  }

  public async writeText(path: string, text: string): Promise<void> {
    const folder = dirname(path);
    await mkdir(folder, { recursive: true, mode: 0o700 });
    await writeFile(path, text, { mode: 0o600 });
  }

  public async remove(path: string): Promise<void> {
    await rm(path, { recursive: true, force: true });
  }

  public async list(path: string): Promise<string[]> {
    const names = await this.tryList(path);
    return names;
  }

  public async realPath(path: string): Promise<string | undefined> {
    const resolved = await this.tryRealPath(path);
    return resolved;
  }

  private async tryStat(path: string): Promise<boolean> {
    try {
      await stat(path);
      return true;
    } catch (error) {
      return this.ignoreMissing(error, false);
    }
  }

  private async tryRead(path: string): Promise<string | undefined> {
    try {
      return await readFile(path, "utf8");
    } catch (error) {
      return this.ignoreMissing(error, undefined);
    }
  }

  private async tryList(path: string): Promise<string[]> {
    try {
      return await readdir(path);
    } catch (error) {
      return this.ignoreMissing(error, []);
    }
  }

  private async tryRealPath(path: string): Promise<string | undefined> {
    try {
      return await realpath(path);
    } catch (error) {
      return this.ignoreMissing(error, undefined);
    }
  }

  private ignoreMissing<T>(error: unknown, fallback: T): T {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
      return fallback;
    }

    throw error;
  }
}
