import childProcess from "node:child_process";
import type { ChildProcess } from "node:child_process";
import type CommandOptions from "./CommandOptions";
import type ProcessLauncherInterface from "./ProcessLauncherInterface";

/** Spawns the run's servers (Forgejo, the backend) with their output in the run's log. */
export default class ProcessLauncher implements ProcessLauncherInterface {
  private readonly _children: ChildProcess[] = [];

  public start(command: string, args: string[], options: CommandOptions): void {
    const child = childProcess.spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ["ignore", "inherit", "inherit"],
    });
    this._children.push(child);
  }

  public async stopAll(): Promise<void> {
    const children = this._children.splice(0);
    const stops = children.map((child) => this.stop(child));
    await Promise.all(stops);
  }

  private async stop(child: ChildProcess): Promise<void> {
    if (child.exitCode !== null || child.signalCode !== null) {
      return;
    }

    const exited = new Promise<void>(function (resolve) {
      child.once("exit", function () {
        resolve();
      });
    });
    child.kill("SIGTERM");
    await exited;
  }
}
