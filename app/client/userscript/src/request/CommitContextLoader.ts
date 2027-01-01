import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type DiffPreambleRemover from "../diff/DiffPreambleRemover";
import type UnifiedDiffParser from "../diff/UnifiedDiffParser";
import type CommitLocationDto from "../forgejo/CommitLocationDto";
import type CommitMessageDto from "../forgejo/CommitMessageDto";
import type HttpGetInterface from "../forgejo/HttpGetInterface";
import type DiffContextDto from "./DiffContextDto";
import type DiffContextSourceInterface from "./DiffContextSourceInterface";

/**
 * Loads a commit's diff (`commit/{sha}.diff`) with the reviewer's session. The message comes from the
 * page, which shows it already. Loaded once per page.
 */
export default class CommitContextLoader implements DiffContextSourceInterface {
  private _pending: Promise<DiffContextDto> | undefined;

  public constructor(
    private readonly _http: HttpGetInterface,
    private readonly _preamble: DiffPreambleRemover,
    private readonly _diffParser: UnifiedDiffParser,
    private readonly _location: CommitLocationDto,
    private readonly _message: CommitMessageDto,
  ) {}

  public load(): Promise<DiffContextDto> {
    if (this._pending === undefined) {
      this._pending = this.fetch();
      this._pending.catch(() => this.forget());
    }

    return this._pending;
  }

  private forget(): void {
    this._pending = undefined;
  }

  private async fetch(): Promise<DiffContextDto> {
    const owner = encodeURIComponent(this._location.owner);
    const repo = encodeURIComponent(this._location.repo);
    const download = await this._http.getText(`/${owner}/${repo}/commit/${this._location.sha}.diff`);
    const rawDiff = this._preamble.remove(download);
    const files = this._diffParser.parse(rawDiff);
    const target: CommitTargetDto = { kind: "commit", sha: this._location.sha, ...this._message };

    return { rawDiff, files, target };
  }
}
