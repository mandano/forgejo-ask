import path from "node:path";
import type CommandOptions from "../process/CommandOptions";
import type ForgejoSettings from "./ForgejoSettings";

/** The arguments and environment every `forgejo` call of the run shares. */
export default class ForgejoCommand {
  public constructor(private readonly _settings: ForgejoSettings) {}

  /** The binary on PATH; the e2e image installs it to /usr/local/bin. */
  public get binary(): string {
    return "forgejo";
  }

  public get configPath(): string {
    return path.join(this._settings.workPath, "app.ini");
  }

  public args(subcommand: string[]): string[] {
    return [...subcommand, "--config", this.configPath, "--work-path", this._settings.workPath];
  }

  /** Forgejo writes to $HOME (git config), so it gets the scratch folder instead of yours. */
  public options(): CommandOptions {
    return {
      cwd: this._settings.workPath,
      env: { PATH: process.env.PATH, HOME: this._settings.workPath },
    };
  }
}
