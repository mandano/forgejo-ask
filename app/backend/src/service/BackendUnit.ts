import type ContainerServiceLines from "./ContainerServiceLines";
import ServiceNames from "./ServiceNames";
import type UnitQuoting from "./UnitQuoting";

/**
 * The backend's systemd unit. It runs only while the gateway does, which also starts it, so it has
 * no `[Install]` section. The settings are `Environment=` lines, which `podman run --env NAME` passes on.
 */
export default class BackendUnit {
  public constructor(
    private readonly _serviceLines: ContainerServiceLines,
    private readonly _quoting: UnitQuoting,
  ) {}

  /** `settings` must hold no secret: the unit is a plain file. */
  public build(podmanArgs: readonly string[], settings: ReadonlyMap<string, string>): string {
    const service = this._serviceLines.build(ServiceNames.BACKEND_CONTAINER, podmanArgs);
    const environment: string[] = [];
    for (const [name, value] of settings) {
      const assignment = this._quoting.assignment(name, value);
      environment.push(`Environment=${assignment}`);
    }

    const lines = [
      "[Unit]",
      "Description=Forgejo Ask: the backend",
      `BindsTo=${ServiceNames.GATEWAY_UNIT}`,
      `After=${ServiceNames.GATEWAY_UNIT}`,
      "",
      "[Service]",
      ...environment,
      ...service,
      "",
    ];
    return lines.join("\n");
  }
}
