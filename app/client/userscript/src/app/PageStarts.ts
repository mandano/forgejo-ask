import type PageLocationDto from "../forgejo/PageLocationDto";
import type PageStartInterface from "../ui/PageStartInterface";
import type BackendCapabilities from "./BackendCapabilities";
import GatedPageStart from "./GatedPageStart";
import PrPageStart from "./PrPageStart";
import RelocatingPageStart from "./RelocatingPageStart";
import type ThreadRelocationInterface from "./ThreadRelocationInterface";

/**
 * Picks how a page starts. A PR starts at once and relocates its line threads. A commit and a file view
 * start once the backend answers about them; a commit never changes, so only a branch or tag view relocates.
 */
export default class PageStarts {
  public constructor(
    private readonly _capabilities: BackendCapabilities,
    private readonly _diffStart: PageStartInterface,
    private readonly _fileStart: PageStartInterface,
    private readonly _relocation: ThreadRelocationInterface,
  ) {}

  public for(location: PageLocationDto): PageStartInterface {
    if (location.kind === "pr") {
      return new PrPageStart(this._diffStart, this._capabilities, this._relocation);
    }

    if (location.kind === "commit") {
      return new GatedPageStart(this._capabilities, location.kind, this._diffStart);
    }

    if (location.refKind === "commit") {
      return new GatedPageStart(this._capabilities, location.kind, this._fileStart);
    }

    // A branch or tag view relocates only once the backend answers about files, so an older or
    // unreachable backend gets no badge either, as on a commit page.
    const relocating = new RelocatingPageStart(this._fileStart, this._relocation);
    return new GatedPageStart(this._capabilities, location.kind, relocating);
  }
}
