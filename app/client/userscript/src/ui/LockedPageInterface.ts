export default interface LockedPageInterface {
  /** Adds the grey buttons and the red badge. */
  show(root: Element): void;
  /** Takes all of them away again. */
  remove(): void;
}
