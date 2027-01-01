export default interface SettingsListenerInterface {
  /** The settings were asked for, from the panel's gear button or the userscript menu. */
  onOpenSettings(): void;
}
