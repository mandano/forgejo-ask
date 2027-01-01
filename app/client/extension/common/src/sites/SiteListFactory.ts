import OriginList from "userscript/trust/OriginList";
import OriginListGuard from "userscript/trust/OriginListGuard";
import SiteTrust from "userscript/trust/SiteTrust";
import SiteList from "./SiteList";
import type SiteStoreInterface from "./SiteStoreInterface";

/** Builds the site list over a value store, for the page, the options page and the background. */
export default class SiteListFactory {
  public create(values: SiteStoreInterface): SiteList {
    const guard = new OriginListGuard();
    const trusted = new OriginList(values, SiteTrust.TRUSTED_KEY, guard);
    const off = new OriginList(values, SiteTrust.OFF_KEY, guard);
    return new SiteList(values, trusted, off);
  }
}
