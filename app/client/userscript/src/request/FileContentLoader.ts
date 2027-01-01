import type FileLocationDto from "../forgejo/FileLocationDto";
import type TextFileGetInterface from "../forgejo/TextFileGetInterface";

/**
 * Loads the viewed file at the page's commit (`raw/commit/{sha}/{path}`) with the reviewer's session.
 * The sha-keyed URL never serves another commit's file, unlike `raw/branch/…`, which Forgejo lets the
 * browser cache for five minutes. Resolves with nothing for a file that isn't text or is too large to
 * send. Loaded once per page.
 */
export default class FileContentLoader {
  private _pending: Promise<string | undefined> | undefined;

  public constructor(
    private readonly _http: TextFileGetInterface,
    private readonly _location: FileLocationDto,
    private readonly _maxBytes: number,
  ) {}

  public load(): Promise<string | undefined> {
    if (this._pending === undefined) {
      this._pending = this.fetch();
      this._pending.catch(() => this.forget());
    }

    return this._pending;
  }

  private forget(): void {
    this._pending = undefined;
  }

  private fetch(): Promise<string | undefined> {
    const owner = encodeURIComponent(this._location.owner);
    const repo = encodeURIComponent(this._location.repo);
    const segments = this._location.path.split("/").map((segment) => encodeURIComponent(segment));
    const path = segments.join("/");
    return this._http.getTextFile(`/${owner}/${repo}/raw/commit/${this._location.sha}/${path}`, this._maxBytes);
  }
}
