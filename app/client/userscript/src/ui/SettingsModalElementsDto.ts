type SettingsModalElementsDto = {
  /** The element in the page; removing it removes the popup. */
  host: HTMLElement;
  form: HTMLFormElement;
  backendUrl: HTMLInputElement;
  secret: HTMLInputElement;
  defaultMode: HTMLSelectElement;
  defaultModel: HTMLSelectElement;
  showPageButton: HTMLInputElement;
  showFileButtons: HTMLInputElement;
  lineButtonsAtEnd: HTMLInputElement;
  /** Missing outside a pull request page. */
  repoMode?: HTMLSelectElement;
  /** Missing outside a pull request page. */
  repoModel?: HTMLSelectElement;
  /** Shown only when there are two or more local clones to pick from. */
  localRepo?: HTMLSelectElement;
  /** Missing outside a pull request page, and when the backend can't keep clones or isn't reached. */
  keepRepoCache?: HTMLInputElement;
  /** Missing whenever `keepRepoCache` is. */
  clearRepoCache?: HTMLButtonElement;
  /** Where the outcome of clearing is shown; missing whenever `keepRepoCache` is. */
  repoCacheStatus?: HTMLElement;
  /** Missing outside a pull request page. */
  forget?: HTMLButtonElement;
  error: HTMLElement;
  cancel: HTMLButtonElement;
  /** The "×" in the heading row; it closes without saving, as Cancel does. */
  close: HTMLButtonElement;
};

export default SettingsModalElementsDto;
