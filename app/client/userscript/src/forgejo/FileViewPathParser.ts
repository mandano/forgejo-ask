import type RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import type FileViewPathDto from "./FileViewPathDto";

/**
 * Reads owner, repo and ref kind from a file view's path such as `/spike/p11/src/branch/feat/x/src/a.ts`.
 * The segment after `src` is never ambiguous; what follows it is the ref and the file's path together.
 */
export default class FileViewPathParser {
  private static readonly PATTERN = /^\/([^/]+)\/([^/]+)\/src\/([a-z]+)\/(.+)$/;

  public constructor(private readonly _refKinds: RefKindGuard) {}

  public parse(pathname: string): FileViewPathDto | undefined {
    const match = FileViewPathParser.PATTERN.exec(pathname);
    if (match === null) {
      return undefined;
    }

    const [, owner, repo, kind, rest] = match;
    const refKind = this._refKinds.check(kind);
    if (owner === undefined || repo === undefined || refKind === undefined || rest === undefined) {
      return undefined;
    }

    const decoded = [owner, repo, rest].map((part) => this.tryDecode(part));
    const [decodedOwner, decodedRepo, refAndPath] = decoded;
    if (decodedOwner === undefined || decodedRepo === undefined || refAndPath === undefined) {
      return undefined;
    }

    return { owner: decodedOwner, repo: decodedRepo, refKind, refAndPath };
  }

  private tryDecode(part: string): string | undefined {
    try {
      return decodeURIComponent(part);
    } catch {
      return undefined;
    }
  }
}
