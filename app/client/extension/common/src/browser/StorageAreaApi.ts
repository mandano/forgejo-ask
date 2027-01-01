/** The part of `chrome.storage.local` the extension uses. Firefox and Chrome share it. */
type StorageAreaApi = {
  /** `null` reads every key. A key without a value is missing from the result. */
  get: (key: string | null) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
  remove: (key: string) => Promise<void>;
  onChanged: {
    /** Called for changes made anywhere in the extension, this page included. */
    addListener: (listener: (changes: Record<string, unknown>) => void) => void;
  };
};

export default StorageAreaApi;
