import type ButtonLocker from "./ButtonLocker";
import type DiffObserver from "./DiffObserver";
import type LockedBadge from "./LockedBadge";
import type LockedPageInterface from "./LockedPageInterface";
import type PageAskButton from "./PageAskButton";

/** What a page shows while its site isn't trusted: the Ask buttons in grey, and the red badge. */
export default class LockedPage implements LockedPageInterface {
  public constructor(
    private readonly _observer: DiffObserver,
    private readonly _pageButton: PageAskButton | undefined,
    private readonly _locker: ButtonLocker,
    private readonly _badge: LockedBadge,
  ) {}

  public show(root: Element): void {
    this._observer.start(root);
    if (this._pageButton !== undefined) {
      this._pageButton.install(root);
      this._locker.lockAll();
    }

    this._badge.show();
  }

  public remove(): void {
    this._observer.stop();
    this._locker.removeAll();
    this._badge.remove();
  }
}
