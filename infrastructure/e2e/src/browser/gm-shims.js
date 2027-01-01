// The GM_* APIs of a userscript manager, for the built userscript injected by Playwright (and for
// manual checks with the Playwright MCP server: `page.context().addInitScript({ path })`).
// - GM storage lives in sessionStorage under `__gm:<key>`, as JSON.
// - Menu commands are collected in `window.__gmMenu`, so a spec can call one by its name.
// - Shadow roots are forced open, so a spec can reach the settings popup's closed one.
// - GM_xmlhttpRequest sends with the page's fetch, taken before any page script runs, so a spec can
//   watch and route the backend's requests like the page's own. It streams as Violentmonkey does:
//   every progress event carries the whole responseText so far. There is no GM_info, so the
//   userscript takes the manager for one that isn't Tampermonkey.
// It must run before the userscript, in Chromium and Firefox alike.
/* global AbortController, Element, TextDecoder, sessionStorage, window */
(function () {
  const PREFIX = "__gm:";
  const pageFetch = window.fetch.bind(window);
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
  const call = function (callback, response) {
    if (typeof callback === "function") {
      callback(response);
    }
  };
  const send = async function (details, signal) {
    const response = await pageFetch(details.url, { method: details.method, headers: details.headers, body: details.data, signal });
    const status = response.status;
    let responseText = "";
    call(details.onreadystatechange, { status, readyState: 2, responseText });
    const decoder = new TextDecoder();
    const reader = response.body === null ? undefined : response.body.getReader();
    while (reader !== undefined) {
      const chunk = await reader.read();
      if (chunk.done) {
        break;
      }
      responseText += decoder.decode(chunk.value, { stream: true });
      call(details.onprogress, { status, readyState: 3, responseText });
    }
    call(details.onload, { status, readyState: 4, responseText });
  };
  window.GM_xmlhttpRequest = function (details) {
    const controller = new AbortController();
    send(details, controller.signal).catch(function () {
      const callback = controller.signal.aborted ? details.onabort : details.onerror;
      call(callback, { status: 0, readyState: 4 });
    });
    return {
      abort: function () {
        controller.abort();
      },
    };
  };
})();
