import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type UnifiedDiffParser from "../diff/UnifiedDiffParser";
import type HtmlParserInterface from "../forgejo/HtmlParserInterface";
import type HttpGetInterface from "../forgejo/HttpGetInterface";
import type PrLocationDto from "../forgejo/PrLocationDto";
import type PrMetadataDto from "../forgejo/PrMetadataDto";
import type PrPageReader from "../forgejo/PrPageReader";
import type DiffContextDto from "./DiffContextDto";
import type DiffContextSourceInterface from "./DiffContextSourceInterface";

/**
 * Loads the PR diff (`pulls/{n}.diff`) and the title and description from the conversation page
 * (`pulls/{n}`; the files page doesn't show the description). Both use the reviewer's session, which
 * the API doesn't accept on instances that require sign-in. Loaded once per page.
 */
export default class PrContextLoader implements DiffContextSourceInterface {
  private _pending: Promise<DiffContextDto> | undefined;

  public constructor(
    private readonly _http: HttpGetInterface,
    private readonly _diffParser: UnifiedDiffParser,
    private readonly _htmlParser: HtmlParserInterface,
    private readonly _pageReader: PrPageReader,
    private readonly _location: PrLocationDto,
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
    const prPath = `/${owner}/${repo}/pulls/${this._location.number}`;
    const diffRequest = this._http.getText(`${prPath}.diff`);
    const metadataRequest = this.metadata(prPath);

    const [rawDiff, metadata] = await Promise.all([diffRequest, metadataRequest]);
    const files = this._diffParser.parse(rawDiff);
    const target: PrTargetDto = { kind: "pr", pr: this._location.number, title: metadata.title, description: metadata.description };

    return { rawDiff, files, target };
  }

  /** Title and description are nice to have; the question still works without them. */
  private async metadata(url: string): Promise<PrMetadataDto> {
    const html = await this.tryPage(url);
    if (html === undefined) {
      return { title: "", description: "" };
    }

    const page = this._htmlParser.parse(html);
    return this._pageReader.read(page);
  }

  private async tryPage(url: string): Promise<string | undefined> {
    try {
      return await this._http.getText(url);
    } catch {
      return undefined;
    }
  }
}
