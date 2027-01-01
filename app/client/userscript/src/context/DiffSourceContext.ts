import type AskRequestSourceInterface from "../app/AskRequestSourceInterface";
import DiffFileFinder from "../diff/DiffFileFinder";
import DiffPreambleRemover from "../diff/DiffPreambleRemover";
import DiffSideLines from "../diff/DiffSideLines";
import DiffTrimmer from "../diff/DiffTrimmer";
import HunkLocator from "../diff/HunkLocator";
import PrDiffTrimmer from "../diff/PrDiffTrimmer";
import UnifiedDiffParser from "../diff/UnifiedDiffParser";
import type CommitLocationDto from "../forgejo/CommitLocationDto";
import CommitMessageReader from "../forgejo/CommitMessageReader";
import DiffRowReader from "../forgejo/DiffRowReader";
import HtmlParser from "../forgejo/HtmlParser";
import PrPageReader from "../forgejo/PrPageReader";
import type PrLocationDto from "../forgejo/PrLocationDto";
import type RowReaderInterface from "../forgejo/RowReaderInterface";
import SameOriginHttpGet from "../forgejo/SameOriginHttpGet";
import AskRequestBuilder from "../request/AskRequestBuilder";
import type ButtonPreferences from "../settings/ButtonPreferences";
import CommitContextLoader from "../request/CommitContextLoader";
import type DiffContextSourceInterface from "../request/DiffContextSourceInterface";
import DiffAskRequests from "../request/DiffAskRequests";
import DiffLineSource from "../request/DiffLineSource";
import PrContextLoader from "../request/PrContextLoader";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type ButtonLayoutDto from "../ui/ButtonLayoutDto";
import ButtonLayouts from "../ui/ButtonLayouts";
import type AppRuntime from "./AppRuntime";
import type SourceContextInterface from "./SourceContextInterface";

/** A PR's or a commit's diff, loaded once from Forgejo and shared by the questions and the line threads. */
export default class DiffSourceContext implements SourceContextInterface {
  /** About 100k tokens; larger diffs are cut down to the current file, or for a PR or commit question to the files that fit. */
  public static readonly MAX_DIFF_CHARACTERS = 400_000;

  private _diff: DiffContextSourceInterface | undefined;
  private _fileFinder: DiffFileFinder | undefined;
  private _lineSource: DiffLineSource | undefined;
  private _requests: DiffAskRequests | undefined;
  private _reader: DiffRowReader | undefined;

  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _location: PrLocationDto | CommitLocationDto,
    private readonly _buttons: ButtonPreferences,
  ) {}

  public get diff(): DiffContextSourceInterface {
    if (this._diff === undefined) {
      this._diff = this.loader();
    }

    return this._diff;
  }

  public get fileFinder(): DiffFileFinder {
    if (this._fileFinder === undefined) {
      this._fileFinder = new DiffFileFinder();
    }

    return this._fileFinder;
  }

  public get lineSource(): LineSourceInterface {
    if (this._lineSource === undefined) {
      const sides = new DiffSideLines();
      this._lineSource = new DiffLineSource(this.diff, this.fileFinder, sides);
    }

    return this._lineSource;
  }

  public get requests(): AskRequestSourceInterface {
    if (this._requests === undefined) {
      const max = DiffSourceContext.MAX_DIFF_CHARACTERS;
      const hunks = new HunkLocator();
      const fileTrimmer = new DiffTrimmer(max);
      const prTrimmer = new PrDiffTrimmer(max);
      const builder = new AskRequestBuilder(this.fileFinder, hunks, fileTrimmer, prTrimmer, this._location);
      this._requests = new DiffAskRequests(this.diff, builder);
    }

    return this._requests;
  }

  public get reader(): RowReaderInterface {
    if (this._reader === undefined) {
      this._reader = new DiffRowReader();
    }

    return this._reader;
  }

  /** The settings decide whether the file headers get an "Ask about file" button, and on which side the line buttons are. */
  public get layout(): ButtonLayoutDto {
    const layout = this._buttons.showsFileButtons() ? ButtonLayouts.DIFF : ButtonLayouts.DIFF_LINES_ONLY;
    return this._buttons.putsLineButtonsAtEnd() ? { ...layout, lineButtonsAtEnd: true } : layout;
  }

  private loader(): DiffContextSourceInterface {
    const location = this._location;
    const http = new SameOriginHttpGet(this._runtime.fetch);
    const diffParser = new UnifiedDiffParser();
    if (location.kind === "pr") {
      // A PR's title and description come from its conversation page.
      const domParser = new this._runtime.DOMParser();
      const htmlParser = new HtmlParser(domParser);
      const pageReader = new PrPageReader();
      return new PrContextLoader(http, diffParser, htmlParser, pageReader, location);
    }

    // A commit page shows its message.
    const messageReader = new CommitMessageReader();
    const message = messageReader.read(this._runtime.document);
    const preamble = new DiffPreambleRemover();
    return new CommitContextLoader(http, preamble, diffParser, location, message);
  }
}
