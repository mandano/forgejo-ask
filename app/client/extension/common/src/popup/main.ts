import ActiveTab from "./ActiveTab";
import ToolbarMenu from "./ToolbarMenu";

const tab = new ActiveTab(chrome.tabs);
const menu = new ToolbarMenu(document, tab, chrome.runtime, () => window.close());
menu.show();
