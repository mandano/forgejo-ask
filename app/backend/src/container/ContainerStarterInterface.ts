import type RunningContainerInterface from "./RunningContainerInterface";

export default interface ContainerStarterInterface {
  /** `args` are podman's, starting with `run`. */
  start(args: string[]): RunningContainerInterface;
}
