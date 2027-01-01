import type OriginResultDto from "./OriginResultDto";

/**
 * Which Forgejo a request is about: the origin of the page, as the client reports it, checked
 * against the allowed ones. The `Origin` header can't say it, because `GM_xmlhttpRequest` sends
 * none. A client from before the field reports nothing; that is fine while there is only one
 * instance, and refused otherwise, since the same `owner/name` may exist on each of them.
 */
export default class ReportedOriginPolicy {
  public constructor(private readonly _allowed: readonly string[]) {}

  public check(value: unknown): OriginResultDto {
    if (value === undefined || value === null) {
      return this.unreported();
    }

    if (typeof value !== "string" || !this._allowed.includes(value)) {
      return { valid: false, error: "origin must be a Forgejo this backend serves (FORGEJO_ASK_ALLOWED_ORIGIN)" };
    }

    return { valid: true, origin: value };
  }

  private unreported(): OriginResultDto {
    const [only, ...others] = this._allowed;
    if (only === undefined || others.length > 0) {
      return { valid: false, error: "origin is required, since this backend serves several Forgejo instances: update the userscript" };
    }

    return { valid: true, origin: only };
  }
}
