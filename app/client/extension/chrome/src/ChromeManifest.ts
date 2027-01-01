import type ExtensionManifest from "@forgejo-ask/extension/build/ExtensionManifest";
import type ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import type VersionLabelDto from "@forgejo-ask/extension/build/VersionLabelDto";

type ChromeExtensionManifest = ExtensionManifest & {
  version_name: string;
  minimum_chrome_version: string;
  background: { service_worker: string };
};

/** The manifest for Chrome, Chromium and Edge. */
export default class ChromeManifest {
  /** The first version with `AbortSignal.any`, the newest API the code needs. */
  public static readonly MINIMUM_VERSION = "116";

  public constructor(private readonly _base: ManifestBase) {}

  public run(version: VersionLabelDto): ChromeExtensionManifest {
    const base = this._base.run(version.version);
    return {
      ...base,
      version_name: version.label,
      minimum_chrome_version: ChromeManifest.MINIMUM_VERSION,
      background: { service_worker: "background.js" },
    };
  }
}
