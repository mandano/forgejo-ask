import SitesForm from "../../src/settings/SitesForm";
import SitesSection from "../../src/ui/SitesSection";
import CreateSiteTrust from "../trust/CreateSiteTrust";

/** The settings popup's "Sites" section; its page never reloads. */
export default class CreateSitesSection {
  public run(document: Document, trust = new CreateSiteTrust().run()): SitesSection {
    const form = new SitesForm(trust, function () {});
    return new SitesSection(document, form);
  }
}
