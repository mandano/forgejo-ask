export default interface PanelRestoreListenerInterface {
  /** The user restored the minimized panel; it is already shown in full. */
  onRestore(): void;
}
