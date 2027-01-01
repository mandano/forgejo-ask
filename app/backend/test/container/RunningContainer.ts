import type RunningContainerInterface from "../../src/container/RunningContainerInterface";
import Deferred from "../Deferred";

/** A container the test brings up and ends by hand. `stop()` ends it with code 0, as podman does after a clean stop. */
export default class RunningContainer implements RunningContainerInterface {
  public readonly ready: Promise<void>;
  public readonly exited: Promise<number>;
  public stops = 0;
  private readonly _ready = new Deferred<void>();
  private readonly _exited = new Deferred<number>();

  public constructor() {
    this.ready = this._ready.promise;
    this.exited = this._exited.promise;
  }

  public comeUp(): void {
    this._ready.resolve(undefined);
  }

  public exit(code: number): void {
    this._exited.resolve(code);
  }

  public stop(): void {
    this.stops++;
    this.exit(0);
  }
}
