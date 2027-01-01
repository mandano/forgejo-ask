import type AskRequestSourceInterface from "../app/AskRequestSourceInterface";
import type FileLocationDto from "../forgejo/FileLocationDto";
import FileViewRowReader from "../forgejo/FileViewRowReader";
import type RowReaderInterface from "../forgejo/RowReaderInterface";
import SameOriginTextFileGet from "../forgejo/SameOriginTextFileGet";
import FileAskRequestBuilder from "../request/FileAskRequestBuilder";
import FileAskRequests from "../request/FileAskRequests";
import FileContentLoader from "../request/FileContentLoader";
import FileLineSource from "../request/FileLineSource";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type ButtonPreferences from "../settings/ButtonPreferences";
import type ButtonLayoutDto from "../ui/ButtonLayoutDto";
import ButtonLayouts from "../ui/ButtonLayouts";
import type AppRuntime from "./AppRuntime";
import DiffSourceContext from "./DiffSourceContext";
import type SourceContextInterface from "./SourceContextInterface";

/** The viewed file, loaded once from Forgejo and shared by the questions and the line threads. */
export default class FileSourceContext implements SourceContextInterface {
  /** A viewed file larger than this isn't sent in the `diff` mode; the agent modes read it from the repository. */
  public static readonly MAX_FILE_BYTES = DiffSourceContext.MAX_DIFF_CHARACTERS;

  private _file: FileContentLoader | undefined;
  private _lineSource: FileLineSource | undefined;
  private _requests: FileAskRequests | undefined;
  private _reader: FileViewRowReader | undefined;

  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _location: FileLocationDto,
    private readonly _buttons: ButtonPreferences,
  ) {}

  public get file(): FileContentLoader {
    if (this._file === undefined) {
      const http = new SameOriginTextFileGet(this._runtime.fetch);
      this._file = new FileContentLoader(http, this._location, FileSourceContext.MAX_FILE_BYTES);
    }

    return this._file;
  }

  public get lineSource(): LineSourceInterface {
    if (this._lineSource === undefined) {
      this._lineSource = new FileLineSource(this.file, this._location.path);
    }

    return this._lineSource;
  }

  public get requests(): AskRequestSourceInterface {
    if (this._requests === undefined) {
      const builder = new FileAskRequestBuilder(this._location);
      this._requests = new FileAskRequests(this.file, builder);
    }

    return this._requests;
  }

  public get reader(): RowReaderInterface {
    if (this._reader === undefined) {
      this._reader = new FileViewRowReader(this._location.path);
    }

    return this._reader;
  }

  /** The settings decide on which side the line buttons are; the file button is always there. */
  public get layout(): ButtonLayoutDto {
    return this._buttons.putsLineButtonsAtEnd() ? { ...ButtonLayouts.FILE_VIEW, lineButtonsAtEnd: true } : ButtonLayouts.FILE_VIEW;
  }
}
