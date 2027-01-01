// The GM_* APIs of a userscript manager, for the built userscript injected by Playwright (and for
// manual checks with the Playwright MCP server: `page.context().addInitScript({ path })`).
// - GM storage lives in sessionStorage under `__gm:<key>`, as JSON.
// - Menu commands are collected in `window.__gmMenu`, so a spec can call one by its name.
// - Shadow roots are forced open, so a spec can reach the settings popup's closed one.
// - The suite's pages are http, where the userscript uses fetch; GM_xmlhttpRequest only reports misuse.
// It must run before the userscript, in Chromium and Firefox alike.
/* global Element, sessionStorage, window */
(function () {
  const PREFIX = "__gm:";
  const attachShadow = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    return attachShadow.call(this, { ...init, mode: "open" });
  };

  window.GM_getValue = function (key, fallback) {
    const raw = sessionStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  };
  window.GM_setValue = function (key, value) {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  };
  window.GM_deleteValue = function (key) {
    sessionStorage.removeItem(PREFIX + key);
  };
  window.__gmMenu = {};
  window.GM_registerMenuCommand = function (name, callback) {
    window.__gmMenu[name] = callback;
  };
  window.GM_xmlhttpRequest = function (details) {
    throw new Error(`GM_xmlhttpRequest is not expected on http pages: ${details.url}`);
  };
})();
