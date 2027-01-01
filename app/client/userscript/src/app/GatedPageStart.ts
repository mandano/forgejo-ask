import type TargetKind from "@forgejo-ask/shared/TargetKind";
import type PageStartInterface from "../ui/PageStartInterface";
import type BackendCapabilities from "./BackendCapabilities";

/**
 * Starts a page only once the backend says it answers questions about this kind of target. A backend
 * from before commit and file questions answers PR questions only, so a commit page shows no button instead of a
 * button that gets `400`. A backend that can't be reached shows none either, until the page is reloaded.
 */
export default class GatedPageStart implements PageStartInterface {
  public constructor(
    private readonly _capabilities: BackendCapabilities,
    private readonly _kind: TargetKind,
    private readonly _start: PageStartInterface,
  ) {}

  /** Starts without waiting, so it looks like any other page start. */
  public start(root: Element): void {
    void this.run(root);
  }

  public async run(root: Element): Promise<void> {
    await this._capabilities.refresh();
    const current = this._capabilities.current;
    if (current !== undefined && current.targets.includes(this._kind)) {
      this._start.start(root);
    }
  }
}
