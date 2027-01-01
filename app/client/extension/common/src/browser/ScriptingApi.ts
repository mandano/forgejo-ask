import type ContentScriptDto from "./ContentScriptDto";

/** The part of `chrome.scripting` the extension uses. Firefox and Chrome share it. */
type ScriptingApi = {
  getRegisteredContentScripts: (filter: { ids: string[] }) => Promise<{ id: string }[]>;
  registerContentScripts: (scripts: ContentScriptDto[]) => Promise<void>;
  updateContentScripts: (scripts: ContentScriptDto[]) => Promise<void>;
  unregisterContentScripts: (filter: { ids: string[] }) => Promise<void>;
};

export default ScriptingApi;
