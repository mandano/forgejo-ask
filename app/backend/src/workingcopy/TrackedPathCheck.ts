import { isAbsolute, relative, resolve, sep } from "node:path";
import type FileSystemInterface from "../files/FileSystemInterface";
import type LazyTrackedFiles from "./LazyTrackedFiles";

/**
 * Whether a path the agent names (relative to the working copy, or absolute) is a file or folder
 * git tracks there. Links are resolved first and the target must be tracked itself, so a tracked
 * link can't reach an ignored file or anything outside the folder. Nothing below `.git` passes.
 */
export default class TrackedPathCheck {
  private _realRoot: Promise<string | undefined> | undefined;

  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _tracked: LazyTrackedFiles,
    private readonly _root: string,
  ) {}

  /** Lexically, without looking at the disk: whether the path points below a `.git` folder. */
  public isInGitFolder(path: string): boolean {
    const absolute = resolve(this._root, path);
    const rest = relative(this._root, absolute);
    return rest.split(sep).includes(".git");
  }

  /** Lexically, without looking at the disk: whether the path names a tracked file. */
  public async isTrackedName(path: string): Promise<boolean> {
    const rest = this.inside(this._root, resolve(this._root, path));
    const tracked = await this._tracked.get();
    return rest !== undefined && tracked.hasFile(rest);
  }

  public async isFile(path: string): Promise<boolean> {
    const rest = await this.realRest(path);
    const tracked = await this._tracked.get();
    return rest !== undefined && tracked.hasFile(rest);
  }

  /** The top folder, or a folder that holds a tracked file. */
  public async isFolder(path: string): Promise<boolean> {
    const rest = await this.realRest(path);
    const tracked = await this._tracked.get();
    return rest !== undefined && tracked.hasFolder(rest);
  }

  /** The real path relative to the real top folder, as git lists it; `undefined` when missing, outside or below `.git`. */
  private async realRest(path: string): Promise<string | undefined> {
    if (this.isInGitFolder(path)) {
      return undefined;
    }

    this._realRoot ??= this._files.realPath(this._root);
    const realRoot = await this._realRoot;
    const real = await this._files.realPath(resolve(this._root, path));
    if (realRoot === undefined || real === undefined) {
      return undefined;
    }

    const rest = this.inside(realRoot, real);
    return rest === undefined || rest.split(sep).includes(".git") ? undefined : rest;
  }

  private inside(root: string, path: string): string | undefined {
    const rest = relative(root, path);
    if (rest === ".." || rest.startsWith(`..${sep}`) || isAbsolute(rest)) {
      return undefined;
    }

    return rest.split(sep).join("/");
  }
}
