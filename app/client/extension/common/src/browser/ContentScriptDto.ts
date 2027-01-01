/** A content script as `chrome.scripting` registers it. */
type ContentScriptDto = {
  id: string;
  matches: string[];
  js: string[];
  runAt: "document_idle";
  persistAcrossSessions: boolean;
};

export default ContentScriptDto;
