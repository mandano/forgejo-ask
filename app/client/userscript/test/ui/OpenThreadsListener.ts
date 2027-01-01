import type OpenThreadsListenerInterface from "../../src/ui/OpenThreadsListenerInterface";

/** Counts how often the open threads were asked for. */
export default class OpenThreadsListener implements OpenThreadsListenerInterface {
  public opened = 0;

  public onOpenThreads(): void {
    this.opened++;
  }
}
