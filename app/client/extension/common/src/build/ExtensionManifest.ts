/** The manifest fields that are the same in Firefox and Chrome. */
type ExtensionManifest = {
  manifest_version: 3;
  name: string;
  version: string;
  description: string;
  icons: Record<string, string>;
  action: { default_title: string; default_popup: string; default_icon: Record<string, string> };
  options_ui: { page: string; open_in_tab: boolean };
  permissions: string[];
  host_permissions: string[];
  optional_host_permissions: string[];
  content_security_policy: { extension_pages: string };
};

export default ExtensionManifest;
