import type CommandRunnerInterface from "../process/CommandRunnerInterface";
import type ForgejoCommand from "./ForgejoCommand";
import type ForgejoUserDto from "./ForgejoUserDto";

/** Prepares the database and the admin user with the `forgejo` CLI, before the server starts. */
export default class ForgejoAdmin {
  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _command: ForgejoCommand,
  ) {}

  public migrate(): void {
    this.forgejo(["migrate"]);
  }

  public createAdmin(user: ForgejoUserDto): void {
    this.forgejo([
      "admin",
      "user",
      "create",
      "--admin",
      "--username",
      user.name,
      "--password",
      user.password,
      "--email",
      `${user.name}@example.invalid`,
      "--must-change-password=false",
    ]);
  }

  private forgejo(subcommand: string[]): void {
    const args = this._command.args(subcommand);
    const options = this._command.options();
    this._runner.run(this._command.binary, args, options);
  }
}
