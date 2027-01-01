/** `off` wins over `trusted`: the script adds nothing to such a site. */
type SiteTrustState = "trusted" | "untrusted" | "off";

export default SiteTrustState;
