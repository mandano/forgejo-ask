import ValueStore from "userscript/test/settings/ValueStore";
import type SiteStoreInterface from "../../src/sites/SiteStoreInterface";

/** A value store in memory that lists its keys. */
export default class SiteStore extends ValueStore implements SiteStoreInterface {
  public keys(): string[] {
    return [...this.values.keys()];
  }
}
