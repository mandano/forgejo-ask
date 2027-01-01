/** Compares the backend's wire protocol version (its `protocol` event) with this side's own. */
export default class ProtocolVersionCheck {
  /** `_product` names this side in the message. */
  public constructor(
    private readonly _version: number,
    private readonly _product: string,
  ) {}

  /** The message to show when the versions differ, naming the side to update; `undefined` when they match. */
  public mismatch(backendVersion: number): string | undefined {
    if (backendVersion === this._version) {
      return undefined;
    }

    const outdated = backendVersion > this._version ? this._product : "backend";
    return `The backend speaks protocol version ${backendVersion}, this ${this._product} version ${this._version}. Update the ${outdated}.`;
  }
}
