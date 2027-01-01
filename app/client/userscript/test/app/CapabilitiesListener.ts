import type CapabilitiesListenerInterface from "../../src/app/CapabilitiesListenerInterface";

export default class CapabilitiesListener implements CapabilitiesListenerInterface {
  public calls = 0;

  public onCapabilities(): void {
    this.calls++;
  }
}
