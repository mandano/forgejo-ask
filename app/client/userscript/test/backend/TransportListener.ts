import type TransportListenerInterface from "../../src/backend/TransportListenerInterface";

export default class TransportListener implements TransportListenerInterface {
  public readonly statuses: number[] = [];
  public readonly texts: string[] = [];

  public onStatus(status: number): void {
    this.statuses.push(status);
  }

  public onText(text: string): void {
    this.texts.push(text);
  }
}
