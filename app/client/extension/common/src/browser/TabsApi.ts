/** The part of `chrome.tabs` the extension uses. It needs no `tabs` permission, since no tab's URL or title is read. */
type TabsApi = {
  query: (filter: { active: boolean; currentWindow: boolean }) => Promise<{ id?: number }[]>;
  /** Rejects when the extension doesn't run in that tab. */
  sendMessage: (tabId: number, message: unknown) => Promise<unknown>;
};

export default TabsApi;
