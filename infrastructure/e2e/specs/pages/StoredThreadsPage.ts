import type { Page } from "@playwright/test";

/**
 * The userscript's entries in the page's `localStorage`: threads under `forgejo-ask:` and backend
 * sessions waiting for deletion under `forgejo-ask-resolve:`. The specs read them as a user's
 * browser would keep them, and change a stored thread only where the suite can't produce it.
 */
export default class StoredThreadsPage {
  private static readonly THREAD_NAMESPACE = "forgejo-ask:";
  private static readonly RESOLVE_NAMESPACE = "forgejo-ask-resolve:";

  public constructor(private readonly _page: Page) {}

  /**
   * Gives the page's only stored thread a backend session, as an agent mode's first answer would.
   * The specs that use it ask in `diff` mode, which announces no session.
   */
  public async attachSession(sessionId: string): Promise<void> {
    const args = { namespace: StoredThreadsPage.THREAD_NAMESPACE, sessionId };
    await this._page.evaluate(function ({ namespace, sessionId }) {
      const keys = Object.keys(localStorage).filter(function (key) {
        return key.startsWith(namespace);
      });
      const key = keys[0];
      if (keys.length !== 1 || key === undefined) {
        throw new Error(`expected one stored thread, found ${keys.length}`);
      }

      const raw = localStorage.getItem(key);
      if (raw === null) {
        throw new Error(`the thread ${key} is gone`);
      }

      const thread: unknown = JSON.parse(raw);
      const withSession = typeof thread === "object" && thread !== null ? { ...thread, sessionId } : thread;
      localStorage.setItem(key, JSON.stringify(withSession));
    }, args);
  }

  /** The session ids waiting in the resolve queue. */
  public async queuedSessions(): Promise<string[]> {
    return this._page.evaluate(function (namespace: string) {
      return Object.keys(localStorage)
        .filter(function (key) {
          return key.startsWith(namespace);
        })
        .map(function (key) {
          return key.slice(namespace.length);
        });
    }, StoredThreadsPage.RESOLVE_NAMESPACE);
  }
}
