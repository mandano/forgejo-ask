import type ValueStoreInterface from "userscript/settings/ValueStoreInterface";

/** A value store that can list its keys, since every added site has a key of its own. */
export default interface SiteStoreInterface extends ValueStoreInterface {
  keys(): string[];
}
