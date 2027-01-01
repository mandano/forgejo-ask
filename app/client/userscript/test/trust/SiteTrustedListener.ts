import type ClickedTargetDto from "../../src/trust/ClickedTargetDto";
import type SiteTrustedListenerInterface from "../../src/trust/SiteTrustedListenerInterface";

export default class SiteTrustedListener implements SiteTrustedListenerInterface {
  public readonly clicks: (ClickedTargetDto | undefined)[] = [];

  public onTrusted(_root: Element, clicked: ClickedTargetDto | undefined): void {
    this.clicks.push(clicked);
  }
}
