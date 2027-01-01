import type BodyValidatorInterface from "./BodyValidatorInterface";
import type ValidationResultDto from "./ValidationResultDto";

/**
 * Rejects a body whose `protocol` differs from the backend's version before the inner validator reads
 * it: a client on another version may send fields this backend misreads. A missing (or `null`) version
 * comes from a client before the field and counts as version 1.
 */
export default class ClientProtocolValidator<T> implements BodyValidatorInterface<T> {
  private static readonly UNVERSIONED = 1;

  public constructor(
    private readonly _version: number,
    private readonly _inner: BodyValidatorInterface<T>,
  ) {}

  public validate(body: unknown): ValidationResultDto<T> {
    if (typeof body !== "object" || body === null) {
      return this._inner.validate(body);
    }

    const error = this.error(body);
    if (error !== undefined) {
      return { valid: false, error };
    }

    return this._inner.validate(body);
  }

  private error(body: object): string | undefined {
    const value: unknown = Reflect.get(body, "protocol");
    const version = value === undefined || value === null ? ClientProtocolValidator.UNVERSIONED : value;
    if (typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) {
      return "protocol must be a whole number from 1";
    }

    if (version === this._version) {
      return undefined;
    }

    const outdated = version > this._version ? "backend" : "client";
    return `the client speaks protocol version ${version}, this backend version ${this._version}: update the ${outdated}`;
  }
}
