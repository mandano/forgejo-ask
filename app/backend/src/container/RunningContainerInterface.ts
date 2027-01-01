/** A container the launcher started and stays attached to. */
export default interface RunningContainerInterface {
  /** Resolves with the first output, which a container writes once it is up. */
  readonly ready: Promise<void>;
  /** Resolves with the exit code; never rejects. */
  readonly exited: Promise<number>;
  /** Asks the container to stop. Harmless when it already has. */
  stop(): void;
}
