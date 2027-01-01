import SitesEditor from "../../src/options/SitesEditor";
import SiteAddressParser from "../../src/sites/SiteAddressParser";
import type SiteList from "../../src/sites/SiteList";
import SitePatterns from "../../src/sites/SitePatterns";
import SitePermissions from "../../src/sites/SitePermissions";
import type ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import type Permissions from "../browser/Permissions";

/** The options page's logic over the given list and browser permissions. */
export default class CreateSitesEditor {
  public run(sites: SiteList, permissions: Permissions, values: Pick<ExtensionValueStore, "settled">): SitesEditor {
    const sitePermissions = new SitePermissions(permissions, new SitePatterns());
    return new SitesEditor(sites, new SiteAddressParser(), sitePermissions, values);
  }
}
