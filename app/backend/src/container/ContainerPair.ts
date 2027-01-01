import type ContainerStarterInterface from "./ContainerStarterInterface";
import type RunningContainerInterface from "./RunningContainerInterface";

/**
 * Runs the gateway and the backend's container together: the gateway first, since it creates the
 * proxy's socket, and when one of them ends, the other is stopped too. Without its gateway the
 * backend reaches nothing, and without the backend the gateway has nothing to do.
 */
export default class ContainerPair {
  private readonly _running: RunningContainerInterface[] = [];
  private _stopped = false;

  public constructor(private readonly _starter: ContainerStarterInterface) {}

  /** Resolves with the exit code of the container that ended first, once both have ended. */
  public async run(gatewayArgs: string[], backendArgs: string[]): Promise<number> {
    const gateway = this.start(gatewayArgs);
    const isUp = await Promise.race([gateway.ready.then(() => true), gateway.exited.then(() => false)]);
    if (!isUp || this._stopped) {
      return gateway.exited;
    }

    const backend = this.start(backendArgs);
    const code = await Promise.race([gateway.exited, backend.exited]);
    this.stop();
    await Promise.all([gateway.exited, backend.exited]);
    return code;
  }

  public stop(): void {
    this._stopped = true;
    for (const container of this._running) {
      container.stop();
    }
  }

  private start(args: string[]): RunningContainerInterface {
    const container = this._starter.start(args);
    this._running.push(container);
    return container;
  }
}
