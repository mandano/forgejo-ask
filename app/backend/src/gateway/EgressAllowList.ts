import type EgressTargetDto from "./EgressTargetDto";

/** The only hosts and ports the gateway connects to. Both must match exactly: no wildcards, no subdomains. */
export default class EgressAllowList {
  public constructor(private readonly _targets: readonly EgressTargetDto[]) {}

  public allows(target: EgressTargetDto): boolean {
    return this._targets.some(function (allowed: EgressTargetDto): boolean {
      return allowed.host === target.host && allowed.port === target.port;
    });
  }

  /** `api.anthropic.com:443, localhost:3000`, or `nothing`. */
  public describe(): string {
    const names: string[] = [];
    for (const { host, port } of this._targets) {
      names.push(`${host}:${port}`);
    }

    return names.length === 0 ? "nothing" : names.join(", ");
  }
}
