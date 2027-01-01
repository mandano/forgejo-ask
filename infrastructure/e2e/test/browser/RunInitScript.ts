import vm from "node:vm";

type InitScriptResult = {
  /** The DOMContentLoaded listeners the script added. */
  listeners: number;
  /** What the userscript body set on `ran`, once the listeners ran. */
  ran: boolean;
  /** What the script stored in sessionStorage. */
  stored: Record<string, string>;
};

/**
 * Runs an init script in a bare context with the few page globals it uses (`location`, `document`,
 * `sessionStorage`), then fires DOMContentLoaded. A userscript body under test sets `ran = true`.
 */
export default class RunInitScript {
  public run(source: string, href: string): InitScriptResult {
    const listeners: (() => void)[] = [];
    const stored: Record<string, string> = {};
    const url = new URL(href);
    const sandbox = {
      ran: false,
      location: { href, origin: url.origin },
      document: {
        addEventListener: function (type: string, listener: () => void): void {
          if (type === "DOMContentLoaded") {
            listeners.push(listener);
          }
        },
      },
      sessionStorage: {
        setItem: function (key: string, value: string): void {
          stored[key] = value;
        },
      },
    };
    const context = vm.createContext(sandbox);
    vm.runInContext(source, context);
    for (const listener of listeners) {
      listener();
    }

    return { listeners: listeners.length, ran: sandbox.ran, stored };
  }
}
