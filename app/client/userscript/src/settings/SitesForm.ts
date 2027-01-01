import type SiteTrust from "../trust/SiteTrust";
import type SitesViewDto from "./SitesViewDto";

/**
 * The site lists in the settings popup, without the DOM. A change takes effect at once. One to this
 * page's own site reloads the page, so its buttons, badge and threads match the new state.
 */
export default class SitesForm {
  public constructor(
    private readonly _trust: SiteTrust,
    private readonly _reload: () => void,
  ) {}

  public view(): SitesViewDto {
    return {
      origin: this._trust.origin,
      isOff: this._trust.state === "off",
      trustedOrigins: this._trust.trustedOrigins,
      offOrigins: this._trust.offOrigins,
    };
  }

  public untrust(origin: string): void {
    this._trust.untrust(origin);
    this.reloadIfHere(origin);
  }

  public switchOn(origin: string): void {
    this._trust.switchOn(origin);
    this.reloadIfHere(origin);
  }

  public switchOffHere(): void {
    this._trust.switchOff();
    this._reload();
  }

  private reloadIfHere(origin: string): void {
    if (origin === this._trust.origin) {
      this._reload();
    }
  }
}
