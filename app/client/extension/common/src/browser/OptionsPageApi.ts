/** The part of `chrome.runtime` that opens the extension's options page. */
type OptionsPageApi = {
  openOptionsPage: () => Promise<void>;
};

export default OptionsPageApi;
