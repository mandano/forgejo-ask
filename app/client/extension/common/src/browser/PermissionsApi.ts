/** The part of `chrome.permissions` the extension uses. `origins` are match patterns. */
type PermissionsApi = {
  /** Asks the user, unless all are granted already. Throws outside a click or another user action. */
  request: (permissions: { origins: string[] }) => Promise<boolean>;
  remove: (permissions: { origins: string[] }) => Promise<boolean>;
};

export default PermissionsApi;
