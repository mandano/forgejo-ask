import SitePermissions from "../sites/SitePermissions";
import type ExtensionManifest from "./ExtensionManifest";

/** Builds the part of the manifest both browsers share. */
export default class ManifestBase {
  public static readonly ICON_SIZES: readonly number[] = [16, 32, 48, 128];

  /** There is no `content_scripts`: the background registers the script on the sites the user adds. */
  public run(version: string): ExtensionManifest {
    const icons = this.icons();
    return {
      manifest_version: 3,
      name: "Forgejo Ask",
      version,
      description: "Privately ask an agent about code on your Forgejo. Needs the self-hosted Forgejo Ask backend on your own Linux computer.",
      icons,
      action: { default_title: "Forgejo Ask", default_popup: "popup.html", default_icon: icons },
      options_ui: { page: "options.html", open_in_tab: true },
      permissions: ["storage", "scripting"],
      host_permissions: [...SitePermissions.BACKEND],
      optional_host_permissions: ["https://*/*", "http://*/*"],
      // Firefox's default adds `upgrade-insecure-requests`, which is wrong for a backend on http.
      content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" },
    };
  }

  private icons(): Record<string, string> {
    const entries = ManifestBase.ICON_SIZES.map((size) => [String(size), `icon-${size}.png`]);
    return Object.fromEntries(entries);
  }
}
