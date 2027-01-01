/**
 * The userscript's settings in GM storage: the keys `backendUrl` and `secret`, and the optional
 * buttons' flags, which the userscript stores as `"true"` when ticked and as no value otherwise.
 */
type GmSettingsDto = {
  backendUrl: string;
  secret: string;
  /** "Ask about PR" (and "Ask about commit"); off by default. */
  showPageButton?: boolean;
  /** "Ask about file" in the diff's file headers; off by default. */
  showFileButtons?: boolean;
};

export default GmSettingsDto;
