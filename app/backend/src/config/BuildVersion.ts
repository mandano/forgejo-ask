type Environment = Record<string, string | undefined>;

/**
 * The version the container build bakes into the image (`FORGEJO_ASK_VERSION`, from
 * `npm run versioning:version -- backend --label`), for the startup log. A backend started from
 * the sources has none.
 */
export default class BuildVersion {
  public static readonly VARIABLE = "FORGEJO_ASK_VERSION";
  private static readonly UNKNOWN = "version unknown (not a container build)";

  public constructor(private readonly _env: Environment) {}

  public describe(): string {
    const version = this._env[BuildVersion.VARIABLE] ?? "";
    const trimmed = version.trim();
    return trimmed === "" ? BuildVersion.UNKNOWN : `version ${trimmed}`;
  }
}
