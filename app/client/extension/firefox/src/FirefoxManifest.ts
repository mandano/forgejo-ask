import type ExtensionManifest from "@forgejo-ask/extension/build/ExtensionManifest";
import type ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import type VersionLabelDto from "@forgejo-ask/extension/build/VersionLabelDto";

type GeckoSettings = {
  id: string;
  strict_min_version: string;
  data_collection_permissions: { required: string[] };
};

type FirefoxExtensionManifest = ExtensionManifest & {
  background: { scripts: string[] };
  browser_specific_settings: { gecko: GeckoSettings };
};

/** The manifest for Firefox. It has no field for the version's label. */
export default class FirefoxManifest {
  /** Never change it after a signed release: Firefox would take the result for another add-on, without the settings. */
  public static readonly ID = "forgejo-ask@forgejo-ask";
  /**
   * The first version that shows `DATA_SENT` when the add-on is installed, on every platform: the desktop
   * does since 140, Firefox for Android since 142, and this minimum counts for both. An older one would
   * need a consent page of our own.
   */
  public static readonly MINIMUM_VERSION = "142.0";
  /**
   * What leaves the browser, in Mozilla's terms: the diff or file and the question. They go to the user's
   * own backend, but Mozilla counts everything handled outside the browser, and the backend passes them to the model.
   */
  public static readonly DATA_SENT: readonly string[] = ["websiteContent"];

  public constructor(private readonly _base: ManifestBase) {}

  public run(version: VersionLabelDto): FirefoxExtensionManifest {
    const base = this._base.run(version.version);
    return {
      ...base,
      background: { scripts: ["background.js"] },
      browser_specific_settings: {
        gecko: {
          id: FirefoxManifest.ID,
          strict_min_version: FirefoxManifest.MINIMUM_VERSION,
          data_collection_permissions: { required: [...FirefoxManifest.DATA_SENT] },
        },
      },
    };
  }
}
