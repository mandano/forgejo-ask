/** Where the browser offers the script's popups outside the page, such as the userscript manager's menu. */
export default interface MenuInterface {
  addSettings(open: () => void): void;
  addOpenThreads(open: () => void): void;
}
