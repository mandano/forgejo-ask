import type ContainerStarterInterface from "../../src/container/ContainerStarterInterface";
import type RunningContainerInterface from "../../src/container/RunningContainerInterface";

/** Hands out the given containers in order and records what each was started with. */
export default class ContainerStarter implements ContainerStarterInterface {
  public readonly started: string[][] = [];

  public constructor(private readonly _containers: RunningContainerInterface[]) {}

  public start(args: string[]): RunningContainerInterface {
    const container = this._containers[this.started.length];
    if (container === undefined) {
      throw new Error("no container left to start");
    }

    this.started.push(args);
    return container;
  }
}
