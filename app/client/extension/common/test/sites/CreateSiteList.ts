import type SiteList from "../../src/sites/SiteList";
import SiteListFactory from "../../src/sites/SiteListFactory";
import SiteStore from "./SiteStore";

/** A site list over a value store in memory, with the given sites added. */
export default class CreateSiteList {
  public run(added: string[] = [], values = new SiteStore()): SiteList {
    const factory = new SiteListFactory();
    const sites = factory.create(values);
    for (const origin of added) {
      sites.add(origin);
    }

    return sites;
  }
}
