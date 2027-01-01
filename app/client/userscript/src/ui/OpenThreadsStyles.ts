/** What the open threads popup adds to the settings popup's CSS (`SettingsStyles`), inside the same kind of shadow root. */
export default class OpenThreadsStyles {
  public static readonly CSS = `
.dialog:focus { outline: none; }
ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
li { display: flex; align-items: center; gap: 8px; padding: 4px 0; border-top: 1px solid var(--color-secondary, #ddd); }
li:first-child { border-top: none; }
.target { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.target a { color: var(--color-primary, #4183c4); text-decoration: none; overflow-wrap: anywhere; }
.target a:hover { text-decoration: underline; }
.meta { font-size: 12px; color: var(--color-text-light, #555); }
.confirm { margin-right: auto; align-self: center; color: var(--color-red, #c00); }
button.danger { border-color: transparent; background: var(--color-red, #db2828); color: var(--color-white, #fff); }
button.danger:hover, button.danger:focus { background: var(--color-red-dark-1, #c82121); color: var(--color-white, #fff); }
`;
}
