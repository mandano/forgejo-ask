export default interface CapabilitiesListenerInterface {
  /** The backend's reply for this repository arrived, or it couldn't be reached. */
  onCapabilities(): void;
}
