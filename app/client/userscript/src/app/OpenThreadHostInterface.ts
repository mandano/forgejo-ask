import type OpenThread from "./OpenThread";

export default interface OpenThreadHostInterface {
  /** The thread shown in the panel, if any. */
  readonly openThread: OpenThread | undefined;
  /** Shows a hint below the thread, if it is still the open one. */
  showStatus(thread: OpenThread, status: string): void;
}
