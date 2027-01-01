/** Told when an answer starts and when it has settled, so leaving the page meanwhile can be confirmed first. */
export default interface LeaveWarningInterface {
  begin(): void;
  end(): void;
}
