import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import FetchTransport from "userscript/backend/FetchTransport";
import StreamTextReader from "userscript/backend/StreamTextReader";
import SettingsStore from "userscript/settings/SettingsStore";
import BackendAddress from "../relay/BackendAddress";
import BackendRelay from "../relay/BackendRelay";
import BackendUrlPolicy from "../relay/BackendUrlPolicy";
import LoopbackUrlPolicy from "../relay/LoopbackUrlPolicy";
import RelayFetch from "../relay/RelayFetch";
import RelayRequestGuard from "../relay/RelayRequestGuard";
import SiteListFactory from "../sites/SiteListFactory";
import SitePatterns from "../sites/SitePatterns";
import SitePermissions from "../sites/SitePermissions";
import SiteScripts from "../sites/SiteScripts";
import ExtensionValueStore from "../storage/ExtensionValueStore";
import SiteSync from "./SiteSync";

// The extension's background: a service worker in Chrome, an event page in Firefox. Every listener is
// added while this file runs, since the browser wakes a stopped background only for those.
const relayFetch = new RelayFetch(fetch.bind(globalThis));
const reader = new StreamTextReader();
const transport = new FetchTransport((url, init) => relayFetch.run(url, init), reader);
const values = new ExtensionValueStore(chrome.storage.local);
const modes = new AskModeGuard();
const settings = new SettingsStore(values, modes);
const address = new BackendAddress(values, settings);
const loopback = new LoopbackUrlPolicy();
const urls = new BackendUrlPolicy(loopback, address);
const requests = new RelayRequestGuard(urls);
const relay = new BackendRelay(chrome.runtime, requests, transport);
relay.start();

const siteLists = new SiteListFactory();
const sites = siteLists.create(values);
const patterns = new SitePatterns();
const scripts = new SiteScripts(chrome.scripting, patterns);
const permissions = new SitePermissions(chrome.permissions, patterns);
const sync = new SiteSync(values, sites, scripts, permissions);
sync.start(chrome.runtime, chrome.storage.local);
