/**
 * The userscript's CSS. All class names start with `forgejo-ask-` so they can't clash with Forgejo's.
 * Colours, corners, inputs and buttons use Forgejo's theme variables and rules, so the UI follows its
 * light and dark themes. Two things differ on purpose: the dashed panel border marks the panel as
 * private, and the markdown is more compact than Forgejo's `.markup`.
 */
export default class AskStyles {
  public static readonly ELEMENT_ID = "forgejo-ask-styles";

  public static readonly CSS = `
.diff-file-box td.lines-code, .non-diff-file-content td.lines-code { position: relative; }
.forgejo-ask-button {
  position: absolute; right: 4px; top: 50%; transform: translateY(-50%); z-index: 2;
  opacity: 0; padding: 0 6px; line-height: 18px; font-size: 11px; font-family: var(--fonts-regular, sans-serif); cursor: pointer;
  border: 1px solid var(--color-light-border, #0000001d); border-radius: var(--border-radius, 4px);
  background: linear-gradient(var(--color-button, #f4f4f5), var(--color-button, #f4f4f5)), var(--color-body, #fff); color: var(--color-text-light, #555);
}
/* On a diff, unless the settings put it at the end of the line: just left of Forgejo's "+", which reaches 12px out of the code cell.
   It covers the line number, so its backgrounds need an opaque layer: the theme's button colours are translucent. */
.diff-file-box .forgejo-ask-button:not(.forgejo-ask-at-end) { right: calc(100% + 13px); top: 0; transform: none; }
/* A file view has no "+", so there the button touches the code cell. Its line numbers are links, so a hidden button lets clicks through to them.
   It must overlap the cell: in a gap, the pointer would leave the line on its way to the button, and the button would hide. */
.non-diff-file-content .forgejo-ask-button:not(.forgejo-ask-at-end) { right: calc(100% - 1px); top: 0; transform: none; }
.non-diff-file-content .lines-code:not(:hover) > .forgejo-ask-button:not(.forgejo-ask-at-end):not(.forgejo-ask-has-thread):not(:focus) { pointer-events: none; }
.forgejo-ask-button:hover, .forgejo-ask-button:focus {
  background: linear-gradient(var(--color-hover, #e4e4e4aa), var(--color-hover, #e4e4e4aa)), var(--color-body, #fff); color: var(--color-text, #222); border-color: var(--color-secondary-dark-2, #bbb);
}
.diff-file-box .lines-code:hover .forgejo-ask-button,
.non-diff-file-content .lines-code:hover .forgejo-ask-button,
.forgejo-ask-button:focus { opacity: 1; }
.forgejo-ask-button.forgejo-ask-has-thread,
.forgejo-ask-file-button.forgejo-ask-has-thread,
.forgejo-ask-pr-button.forgejo-ask-has-thread {
  opacity: 1; border-color: var(--color-primary, #4183c4); color: var(--color-primary, #4183c4);
}
/* A site that isn't trusted: the buttons still show and take clicks, which open the trust dialog. */
.forgejo-ask-button.forgejo-ask-locked, .forgejo-ask-button.forgejo-ask-locked:hover, .forgejo-ask-button.forgejo-ask-locked:focus {
  color: var(--color-text-light-3, #999); background: linear-gradient(var(--color-button, #f4f4f5), var(--color-button, #f4f4f5)), var(--color-body, #fff); border-style: dashed;
}
.forgejo-ask-file-button.forgejo-ask-locked, .forgejo-ask-pr-button.forgejo-ask-locked { opacity: 0.55; }
.forgejo-ask-panel {
  position: absolute; z-index: 1000; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px;
  max-height: 70vh; padding: 10px; border: 2px dashed var(--color-primary, #4183c4); border-radius: var(--border-radius-medium, 6px);
  background: var(--color-box-body, #fff); color: var(--color-text, #222);
  box-shadow: 1px 3px 10px 2px var(--color-shadow, rgba(0, 0, 0, 0.2)); font-size: 13px;
}
.forgejo-ask-panel[hidden], .forgejo-ask-badge[hidden], .forgejo-ask-badge-list[hidden], .forgejo-ask-status[hidden] { display: none; }
.forgejo-ask-panel.forgejo-ask-floating { position: fixed; top: 80px; right: 24px; left: auto; width: min(760px, 90vw); }
/* Above its line, "top" is the panel's bottom edge, so a growing answer extends upwards. */
.forgejo-ask-panel.forgejo-ask-above { transform: translateY(-100%); }
.forgejo-ask-flip[hidden] { display: none; }
.forgejo-ask-header { display: flex; align-items: center; gap: 8px; }
.forgejo-ask-title { font-weight: var(--font-weight-semibold, 600); font-family: var(--fonts-monospace, monospace); flex: 1; overflow-wrap: anywhere; }
.forgejo-ask-private { font-size: 11px; color: var(--color-text-light-2, #777); }
.forgejo-ask-notice {
  flex: 0 1 auto; min-width: 0; font-size: 11px; color: var(--color-primary, #4183c4);
  max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.forgejo-ask-notice.forgejo-ask-notice-status { color: var(--color-red, #c00); }
/* The header is one line while minimized: a long notice is cut off before the title wraps. */
.forgejo-ask-panel.forgejo-ask-minimized .forgejo-ask-title,
.forgejo-ask-panel.forgejo-ask-minimized .forgejo-ask-private { flex-shrink: 0; white-space: nowrap; }
.forgejo-ask-panel.forgejo-ask-minimized > :not(.forgejo-ask-header) { display: none; }
.forgejo-ask-panel.forgejo-ask-minimized .forgejo-ask-title { cursor: pointer; }
.forgejo-ask-icon {
  border: none; background: none; font-size: 18px; line-height: 1; padding: 2px 6px; cursor: pointer;
  color: var(--color-text-light, #555); border-radius: var(--border-radius, 4px);
}
.forgejo-ask-icon:hover, .forgejo-ask-icon:focus { color: var(--color-text, #222); background: var(--color-hover, #e4e4e4aa); }
.forgejo-ask-settings { display: inline-flex; align-items: center; padding: 4px 6px; }
.forgejo-ask-settings svg { fill: currentColor; }
.forgejo-ask-mode { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; color: var(--color-text-light, #555); }
.forgejo-ask-mode-label { font-weight: var(--font-weight-semibold, 600); }
.forgejo-ask-mode-select, .forgejo-ask-input {
  box-sizing: border-box; font: inherit; font-family: var(--fonts-regular, sans-serif); outline: none;
  background: var(--color-input-background, #fff); color: var(--color-input-text, #222);
  border: 1px solid var(--color-input-border, #ccc); border-radius: var(--border-radius, 4px);
}
.forgejo-ask-mode-select { padding: 2px 6px; }
.forgejo-ask-mode-select:hover, .forgejo-ask-input:hover { border-color: var(--color-input-border-hover, #aaa); }
.forgejo-ask-mode-select:focus, .forgejo-ask-input:focus { border-color: var(--color-primary, #4183c4); }
.forgejo-ask-mode-select[hidden], .forgejo-ask-mode-label[hidden] { display: none; }
.forgejo-ask-log { overflow-y: auto; display: flex; flex-direction: column; gap: 6px; min-height: 0; }
.forgejo-ask-turn { white-space: pre-wrap; overflow-wrap: anywhere; padding: 6px 8px; border-radius: var(--border-radius, 4px); }
.forgejo-ask-user { background: var(--color-secondary-alpha-20, rgba(0, 0, 0, 0.05)); font-weight: var(--font-weight-medium, 500); }
.forgejo-ask-assistant { background: var(--color-primary-alpha-10, rgba(65, 131, 196, 0.08)); }
.forgejo-ask-markdown { line-height: 1.5; }
.forgejo-ask-markdown > :first-child { margin-top: 0; }
.forgejo-ask-markdown > :last-child { margin-bottom: 0; }
.forgejo-ask-markdown p, .forgejo-ask-markdown ul, .forgejo-ask-markdown ol, .forgejo-ask-markdown pre,
.forgejo-ask-markdown blockquote, .forgejo-ask-markdown .forgejo-ask-table { margin: 0 0 8px; }
.forgejo-ask-markdown h1, .forgejo-ask-markdown h2, .forgejo-ask-markdown h3,
.forgejo-ask-markdown h4, .forgejo-ask-markdown h5, .forgejo-ask-markdown h6 { margin: 12px 0 6px; line-height: 1.3; font-weight: 600; }
.forgejo-ask-markdown h1 { font-size: 1.3em; }
.forgejo-ask-markdown h2 { font-size: 1.2em; }
.forgejo-ask-markdown h3 { font-size: 1.1em; }
.forgejo-ask-markdown h4, .forgejo-ask-markdown h5, .forgejo-ask-markdown h6 { font-size: 1em; }
.forgejo-ask-markdown ul, .forgejo-ask-markdown ol { padding-left: 22px; }
.forgejo-ask-markdown li > p, .forgejo-ask-markdown li > ul, .forgejo-ask-markdown li > ol { margin: 0; }
.forgejo-ask-markdown code {
  font-family: var(--fonts-monospace, monospace); font-size: 0.92em; padding: 1px 4px; border-radius: var(--border-radius, 4px);
  background: var(--color-markup-code-inline, rgba(0, 0, 0, 0.07));
}
.forgejo-ask-markdown pre {
  overflow-x: auto; white-space: pre; overflow-wrap: normal; padding: 8px; border-radius: var(--border-radius, 4px);
  background: var(--color-markup-code-block, rgba(0, 0, 0, 0.05));
}
.forgejo-ask-markdown pre code { padding: 0; background: none; font-size: 12px; }
.forgejo-ask-markdown blockquote { padding-left: 10px; border-left: 0.25em solid var(--color-secondary, #ddd); color: var(--color-text-light-2, #777); }
.forgejo-ask-markdown hr { border: none; height: 2px; background-color: var(--color-secondary, #ddd); margin: 10px 0; }
.forgejo-ask-markdown .forgejo-ask-table { overflow-x: auto; }
.forgejo-ask-markdown table { border-collapse: collapse; }
.forgejo-ask-markdown th, .forgejo-ask-markdown td { border: 1px solid var(--color-secondary, #ddd); padding: 3px 8px; text-align: left; vertical-align: top; }
.forgejo-ask-markdown th { font-weight: var(--font-weight-semibold, 600); }
.forgejo-ask-markdown a { color: var(--color-primary, #4183c4); }
.forgejo-ask-tools { margin-bottom: 6px; font-size: 12px; color: var(--color-text-light, #555); }
.forgejo-ask-tools > summary { cursor: pointer; }
.forgejo-ask-markdown .forgejo-ask-tools > ul { margin: 4px 0 0; max-height: 30vh; overflow-y: auto; font-family: var(--fonts-monospace, monospace); }
.forgejo-ask-tools .forgejo-ask-tool-denied { color: var(--color-red, #c00); }
.forgejo-ask-request { margin-top: 4px; font-size: 12px; font-weight: var(--font-weight-normal, 400); color: var(--color-text-light, #555); }
.forgejo-ask-request > summary { cursor: pointer; }
.forgejo-ask-request > pre {
  margin: 4px 0 0; max-height: 40vh; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere;
  font-family: var(--fonts-monospace, monospace);
}
.forgejo-ask-status { color: var(--color-red, #c00); }
.forgejo-ask-input { width: 100%; resize: vertical; padding: 6px 8px; line-height: 1.4; }
.forgejo-ask-actions { display: flex; gap: var(--button-spacing, 6px); }
/* Forgejo's ".ui.button { display: flex }" would otherwise show hidden buttons. */
.forgejo-ask-panel .forgejo-ask-actions button[hidden] { display: none; }
.forgejo-ask-badge {
  position: fixed; right: 16px; bottom: 16px; z-index: 1000; font-size: 12px;
  background: var(--color-box-body, #fff); border: 1px solid var(--color-primary, #4183c4); border-radius: var(--border-radius-medium, 6px);
  box-shadow: 1px 3px 10px 2px var(--color-shadow, rgba(0, 0, 0, 0.2));
}
.forgejo-ask-badge-toggle {
  border: none; background: none; padding: 4px 10px; cursor: pointer; font: inherit; font-family: var(--fonts-regular, sans-serif);
  color: var(--color-primary, #4183c4);
}
.forgejo-ask-badge.forgejo-ask-badge-locked { border-color: var(--color-red, #db2828); }
.forgejo-ask-badge-locked .forgejo-ask-badge-toggle { color: var(--color-red, #db2828); }
.forgejo-ask-badge-list { list-style: none; margin: 0; padding: 4px 8px 8px; max-height: 40vh; overflow-y: auto; }
.forgejo-ask-badge-heading { margin-top: 6px; font-weight: var(--font-weight-semibold, 600); color: var(--color-text-light, #555); }
.forgejo-ask-badge-list button {
  border: none; background: none; cursor: pointer; text-align: left; padding: 2px 4px; border-radius: var(--border-radius, 4px);
  font-family: var(--fonts-monospace, monospace); color: inherit;
}
.forgejo-ask-badge-list button:hover, .forgejo-ask-badge-list button:focus { background: var(--color-hover, #e4e4e4aa); }
.forgejo-ask-badge-all { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--color-secondary, #ddd); }
.forgejo-ask-badge-list .forgejo-ask-badge-all button { font-family: var(--fonts-regular, sans-serif); color: var(--color-primary, #4183c4); }
`;

  public inject(document: Document): void {
    if (document.getElementById(AskStyles.ELEMENT_ID) !== null) {
      return;
    }

    const style = document.createElement("style");
    style.id = AskStyles.ELEMENT_ID;
    style.textContent = AskStyles.CSS;
    document.head.append(style);
  }
}
