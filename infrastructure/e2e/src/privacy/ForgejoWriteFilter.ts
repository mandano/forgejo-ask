import type RequestDto from "./RequestDto";

/**
 * Tells whether a browser request writes to Forgejo: any method but GET, HEAD and OPTIONS to the
 * Forgejo origin. The userscript must never send one; nothing is posted to Forgejo automatically.
 */
export default class ForgejoWriteFilter {
  private static readonly READS = ["GET", "HEAD", "OPTIONS"];

  public constructor(private readonly _origin: string) {}

  public isWrite(request: RequestDto): boolean {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    return url.origin === this._origin && !ForgejoWriteFilter.READS.includes(method);
  }
}
