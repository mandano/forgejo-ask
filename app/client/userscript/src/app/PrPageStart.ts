import type PageStartInterface from "../ui/PageStartInterface";
import type BackendCapabilities from "./BackendCapabilities";
import type ThreadRelocationInterface from "./ThreadRelocationInterface";

/**
 * Starts a PR page at once: every backend answers PR questions. The capabilities only fill in the
 * panel's modes and models, and the line threads move to where their lines are after a force-push.
 */
export default class PrPageStart implements PageStartInterface {
  public constructor(
    private readonly _start: PageStartInterface,
    private readonly _capabilities: BackendCapabilities,
    private readonly _relocation: ThreadRelocationInterface,
  ) {}

  public start(root: Element): void {
    this._start.start(root);
    void this._capabilities.refresh();
    void this._relocation.run();
  }
}
