/** The part of `BeforeUnloadEvent` that asks the browser to confirm leaving the page. */
export default interface LeaveEventInterface {
  preventDefault(): void;
  /** Deprecated, but older browsers only ask when it is set. */
  returnValue: unknown;
}
