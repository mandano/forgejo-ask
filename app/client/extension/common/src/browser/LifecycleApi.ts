/** The part of `chrome.runtime` that tells the background about its installation and the browser's start. */
type LifecycleApi = {
  /** Also called after an update, which drops the registered content scripts. */
  onInstalled: { addListener: (listener: () => void) => void };
  onStartup: { addListener: (listener: () => void) => void };
};

export default LifecycleApi;
