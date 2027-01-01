import type SiteAddressParser from "../sites/SiteAddressParser";
import type SiteList from "../sites/SiteList";
import type SitePermissions from "../sites/SitePermissions";
import type ExtensionValueStore from "../storage/ExtensionValueStore";

/** Adds and removes sites for the options page, without the DOM. The background then registers the content script. */
export default class SitesEditor {
  public static readonly NOT_AN_ADDRESS = "Enter the full address of your Forgejo, such as https://codeberg.org.";
  public static readonly NOT_SAVED = "The browser couldn't save the change. Try again.";

  public constructor(
    private readonly _sites: SiteList,
    private readonly _addresses: SiteAddressParser,
    private readonly _permissions: SitePermissions,
    private readonly _values: Pick<ExtensionValueStore, "settled">,
  ) {}

  /** What went wrong, or `undefined`. Call it directly in the user's click (`SitePermissions.request`). */
  public async add(address: string): Promise<string | undefined> {
    const origin = this._addresses.parse(address);
    if (origin === undefined) {
      return SitesEditor.NOT_AN_ADDRESS;
    }

    const granted = await this._permissions.request(origin);
    if (!granted) {
      return `The browser didn't allow access to ${origin}, so it wasn't added.`;
    }

    this._sites.add(origin);
    await this._values.settled();
    return this._sites.isAdded(origin) ? undefined : SitesEditor.NOT_SAVED;
  }

  public async remove(origin: string): Promise<string | undefined> {
    this._sites.remove(origin);
    await this._values.settled();
    return this._sites.isAdded(origin) ? SitesEditor.NOT_SAVED : undefined;
  }
}
