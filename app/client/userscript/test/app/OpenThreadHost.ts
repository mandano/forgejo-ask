import type OpenThread from "../../src/app/OpenThread";
import type OpenThreadHostInterface from "../../src/app/OpenThreadHostInterface";

export default class OpenThreadHost implements OpenThreadHostInterface {
  public readonly statuses: string[] = [];

  public constructor(public openThread: OpenThread | undefined) {}

  public showStatus(thread: OpenThread, status: string): void {
    if (thread === this.openThread) {
      this.statuses.push(status);
    }
  }
}
