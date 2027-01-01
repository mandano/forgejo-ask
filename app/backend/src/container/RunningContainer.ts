import type { ChildProcess } from "node:child_process";
import type LoggerInterface from "../logging/LoggerInterface";
import type RunningContainerInterface from "./RunningContainerInterface";

/** A `podman run` in the foreground. Podman passes the stop signal on to the container. */
export default class RunningContainer implements RunningContainerInterface {
  public readonly ready: Promise<void>;
  public readonly exited: Promise<number>;
  private _stopping = false;

  public constructor(
    private readonly _child: ChildProcess,
    logger: LoggerInterface,
  ) {
    this.ready = new Promise((resolve) => _child.stdout?.once("data", () => resolve()));
    this.exited = new Promise(function (resolve): void {
      // `error`: podman itself couldn't be started; there is no exit code then.
      _child.once("error", function (error: Error): void {
        logger.error(`podman couldn't be started: ${error.message}`, RunningContainer.name);
        resolve(1);
      });
      _child.once("exit", (code) => resolve(code ?? 1));
    });
  }

  /** Signals once: podman stops passing signals on while it cleans up, so a second one would kill it there. */
  public stop(): void {
    if (this._stopping) {
      return;
    }

    this._stopping = true;
    this._child.kill("SIGTERM");
  }
}
