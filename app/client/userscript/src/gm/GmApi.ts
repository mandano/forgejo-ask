import type GmXhrApi from "./GmXhrApi";

/** What the userscript manager provides (see the @grant lines in userscript/build.ts). Only `main.ts` names the `GM_*` globals. */
type GmApi = {
  /** The manager's name from `GM_info`, such as `Tampermonkey`; it needs no @grant. */
  scriptHandler?: string;
  getValue: (key: string, defaultValue?: unknown) => unknown;
  setValue: (key: string, value: unknown) => void;
  deleteValue: (key: string) => void;
  xmlhttpRequest: GmXhrApi;
  registerMenuCommand: (name: string, onClick: () => void) => unknown;
};

export default GmApi;
