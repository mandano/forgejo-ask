import SiteAddressParser from "../sites/SiteAddressParser";
import SiteListFactory from "../sites/SiteListFactory";
import SitePatterns from "../sites/SitePatterns";
import SitePermissions from "../sites/SitePermissions";
import ExtensionValueStore from "../storage/ExtensionValueStore";
import OptionsPage from "./OptionsPage";
import SitesEditor from "./SitesEditor";

async function main(): Promise<void> {
  const values = new ExtensionValueStore(chrome.storage.local);
  await values.load();
  const siteLists = new SiteListFactory();
  const sites = siteLists.create(values);
  const addresses = new SiteAddressParser();
  const patterns = new SitePatterns();
  const permissions = new SitePermissions(chrome.permissions, patterns);
  const editor = new SitesEditor(sites, addresses, permissions, values);
  const page = new OptionsPage(document, sites, editor);
  page.show();
}

void main();
