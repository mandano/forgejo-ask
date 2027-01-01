import { parseHTML } from "linkedom";
import CreateAppRuntime from "userscript/test/context/CreateAppRuntime";
import WebStorage from "userscript/test/storage/WebStorage";
import type ContentApi from "../../src/browser/ContentApi";
import ContentContext from "../../src/content/ContentContext";
import Messages from "../browser/Messages";
import Runtime from "../browser/Runtime";
import StorageArea from "../browser/StorageArea";

type ContentPage = {
  context: ContentContext;
  /** The toolbar menu's messages to the page. */
  messages: Messages;
  area: StorageArea;
  localStorage: WebStorage;
};

/** A content script's context on an empty page of `CreateAppRuntime.ORIGIN`, over the extension APIs in memory. */
export default class CreateContentPage {
  public run(): ContentPage {
    const { window } = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>");
    const localStorage = new WebStorage();
    const location = { origin: CreateAppRuntime.ORIGIN, pathname: "/explore/repos", reload: function () {} };
    const pageWindow = Object.assign(window, { localStorage, location });
    const messages = new Messages();
    const area = new StorageArea();
    const runtime = Object.assign(new Runtime(), { onMessage: messages.onMessage });
    const chrome: ContentApi = { runtime, storage: { local: area } };
    const context = new ContentContext(pageWindow, chrome);
    return { context, messages, area, localStorage };
  }
}
