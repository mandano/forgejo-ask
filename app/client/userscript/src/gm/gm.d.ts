// Globals granted by the userscript manager (see the @grant lines in userscript/build.ts).
import type { GmXhrDetails } from "./GmXhrApi";

declare global {
  /** Missing in the browser tests' stand-in for the manager, so check it with `typeof` first. */
  const GM_info: { scriptHandler?: string } | undefined;
  function GM_xmlhttpRequest(details: GmXhrDetails): { abort(): void };
  function GM_getValue(key: string, defaultValue?: unknown): unknown;
  function GM_setValue(key: string, value: unknown): void;
  function GM_deleteValue(key: string): void;
  function GM_registerMenuCommand(name: string, onClick: () => void): unknown;
}

export {};
