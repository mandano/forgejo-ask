import type BackendAddressInterface from "../../src/relay/BackendAddressInterface";

/** A fixed address; `undefined` stands for settings that can't be read. */
export default class BackendAddress implements BackendAddressInterface {
  public static readonly URL = "http://127.0.0.1:8787";

  /** No default: an `undefined` argument would turn into it. */
  public constructor(private readonly _url: string | undefined) {}

  public load(): Promise<string | undefined> {
    return Promise.resolve(this._url);
  }
}
