/** The part of `chrome.runtime` that receives the toolbar menu's messages in a page. Web pages can't send any. */
type MessagesApi = {
  onMessage: {
    addListener: (listener: (message: unknown, sender: unknown, respond: (answer: unknown) => void) => void) => void;
  };
};

export default MessagesApi;
