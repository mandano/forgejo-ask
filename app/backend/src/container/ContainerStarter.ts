import { spawn } from "node:child_process";
import type LoggerInterface from "../logging/LoggerInterface";
import type ContainerStarterInterface from "./ContainerStarterInterface";
import RunningContainer from "./RunningContainer";
import type RunningContainerInterface from "./RunningContainerInterface";

/** Runs podman and shows the container's output. The secrets reach podman through `env` only: `--env NAME` carries no value. */
export default class ContainerStarter implements ContainerStarterInterface {
  public constructor(
    private readonly _env: Record<string, string | undefined>,
    private readonly _logger: LoggerInterface,
    private readonly _command = "podman",
  ) {}

  /** `detached` puts podman in its own process group, so Ctrl-C reaches it through `stop()` only and not twice. */
  public start(args: string[]): RunningContainerInterface {
    const child = spawn(this._command, args, { stdio: ["ignore", "pipe", "inherit"], env: this._env, detached: true });
    const container = new RunningContainer(child, this._logger);
    child.stdout.pipe(process.stdout, { end: false });
    return container;
  }
}
