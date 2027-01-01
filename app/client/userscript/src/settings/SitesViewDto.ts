/** What the settings popup shows about sites. */
type SitesViewDto = {
  /** This page's site. */
  origin: string;
  /** Whether the script is switched off on this page's site. */
  isOff: boolean;
  trustedOrigins: string[];
  offOrigins: string[];
};

export default SitesViewDto;
