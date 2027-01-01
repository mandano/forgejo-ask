import type CommandOptions from "./CommandOptions";

/** Starts long-running processes and stops all of them at the end of the run. */
export default interface ProcessLauncherInterface {
  start(command: string, args: string[], options: CommandOptions): void;
  stopAll(): Promise<void>;
}
