import type AppRuntime from "./context/AppRuntime";
import AppContextLoader from "./context/AppContextLoader";
import type GmApi from "./gm/GmApi";
import GmPlatform from "./gm/GmPlatform";
import WindowTimer from "./timing/WindowTimer";

// The only place that names the page's and the userscript manager's globals; everything else is wired in `context/`.
const gm: GmApi = {
  scriptHandler: typeof GM_info === "undefined" ? undefined : GM_info.scriptHandler,
  getValue: GM_getValue,
  setValue: GM_setValue,
  deleteValue: GM_deleteValue,
  xmlhttpRequest: GM_xmlhttpRequest,
  registerMenuCommand: GM_registerMenuCommand,
};
const fetch = window.fetch.bind(window);
const setTimeout = window.setTimeout.bind(window);
const timer = new WindowTimer(setTimeout);
const runtime: AppRuntime = {
  window,
  document,
  pathname: window.location.pathname,
  origin: window.location.origin,
  reload: () => window.location.reload(),
  localStorage: window.localStorage,
  fetch,
  setTimeout,
  MutationObserver,
  ResizeObserver,
  DOMParser,
  platform: new GmPlatform(gm, window.location.protocol, fetch, timer),
};
const loader = new AppContextLoader(runtime);
const context = loader.load();
context.start();
