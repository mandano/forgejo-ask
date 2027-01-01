import type PlatformInterface from "../platform/PlatformInterface";

/**
 * What the script takes from the page and from the platform it is installed on. `main.ts` passes the
 * real ones; tests pass their own, so no context reads a global.
 */
type AppRuntime = {
  /** For the comment box's element classes, and `LeaveWarning`'s `beforeunload` listener. */
  window: Window & typeof globalThis;
  document: Document;
  /** `window.location.pathname` and `.origin`, read once at startup. */
  pathname: string;
  origin: string;
  reload: () => void;
  localStorage: Storage;
  /**
   * The page's `fetch`, for requests to the Forgejo site itself; the backend is reached through
   * `platform` only. Bound to `window`: an unbound `fetch` throws "Illegal invocation" in Chromium.
   */
  fetch: typeof globalThis.fetch;
  /** Bound to `window`, like `fetch`. */
  setTimeout: (callback: () => void, milliseconds: number) => unknown;
  MutationObserver: new (callback: MutationCallback) => MutationObserver;
  ResizeObserver: new (callback: ResizeObserverCallback) => ResizeObserver;
  DOMParser: new () => DOMParser;
  platform: PlatformInterface;
};

export default AppRuntime;
