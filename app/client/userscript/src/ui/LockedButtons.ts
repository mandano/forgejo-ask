import type ButtonLocker from "./ButtonLocker";
import type DecoratorInterface from "./DecoratorInterface";

/** Adds the usual Ask buttons and greys them out, also in rows Forgejo loads later. */
export default class LockedButtons implements DecoratorInterface {
  public constructor(
    private readonly _buttons: DecoratorInterface,
    private readonly _locker: ButtonLocker,
  ) {}

  public decorate(root: Element): void {
    this._buttons.decorate(root);
    this._locker.lock(root);
  }
}
