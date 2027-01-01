import type SettingsListenerInterface from "../../src/ui/SettingsListenerInterface";

export default class SettingsListener implements SettingsListenerInterface {
  public opens = 0;

  public onOpenSettings(): void {
    this.opens++;
  }
}
