import type PromoteListenerInterface from "../../src/ui/PromoteListenerInterface";

export default class PromoteListener implements PromoteListenerInterface {
  public promotes = 0;

  public onPromote(): void {
    this.promotes++;
  }
}
