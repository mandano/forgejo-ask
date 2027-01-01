/** What the extension does on an added site: it works, it is switched off there, or its page asks for trust first. */
type SiteState = "trusted" | "off" | "untrusted";

export default SiteState;
