export default interface TransportListenerInterface {
  /** Called once, before any text. */
  onStatus(status: number): void;
  /** Called for every piece of the response body as it arrives. */
  onText(text: string): void;
}
