/**
 * The settings popup's CSS. It lives inside the popup's shadow root, so it needs no prefixes, and
 * Forgejo's own rules can't reach it. It copies the look of Forgejo's modal, form fields and
 * buttons instead, from the theme variables, which do cross the shadow boundary.
 */
export default class SettingsStyles {
  public static readonly CSS = `
.backdrop {
  position: fixed; inset: 0; z-index: 1100; display: flex; align-items: center; justify-content: center;
  background: var(--color-overlay-backdrop, rgba(8, 8, 8, 0.75)); font-size: 14px;
  font-family: var(--fonts-regular, sans-serif); color: var(--color-text, #222);
}
.dialog {
  box-sizing: border-box; width: min(560px, 92vw); max-height: 90vh; overflow-y: auto; padding: 0 16px 16px;
  border-radius: var(--border-radius, 4px); background: var(--color-body, #fff); line-height: 1.4;
  box-shadow: 1px 3px 3px 0 var(--color-shadow, rgba(0, 0, 0, 0.4)), 1px 3px 15px 2px var(--color-shadow, rgba(0, 0, 0, 0.4));
  display: flex; flex-direction: column; gap: 12px;
}
.header {
  position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin: 0 -16px; padding: 8px 8px 8px 16px; background: var(--color-body, #fff);
  border-bottom: 1px solid var(--color-secondary, #ddd);
}
h2 { margin: 0; font-size: 16px; font-weight: var(--font-weight-semibold, 600); color: var(--color-text-dark, #000); }
.close { padding: 2px 9px; font-size: 18px; line-height: 1.2; border-color: transparent; background: transparent; }
fieldset {
  margin: 0; padding: 8px 12px 12px; border: 1px solid var(--color-secondary, #ddd); border-radius: var(--border-radius, 4px);
  display: flex; flex-direction: column; gap: 10px;
}
legend { padding: 0 4px; font-weight: var(--font-weight-semibold, 600); }
label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: var(--font-weight-medium, 500); }
label.check { flex-direction: row; align-items: center; gap: 6px; }
.field { display: flex; flex-direction: column; gap: 3px; }
.hint { margin: 0; font-size: 12px; color: var(--color-text-light, #555); }
details { font-size: 12px; color: var(--color-text-light, #555); }
summary { cursor: pointer; width: fit-content; color: var(--color-primary, #4183c4); }
details p { margin: 4px 0 0; line-height: 1.4; }
input, select {
  box-sizing: border-box; width: 100%; font: inherit; font-size: 14px; font-weight: var(--font-weight-normal, 400);
  padding: 6px 10px; outline: none; border: 1px solid var(--color-input-border, #ccc); border-radius: var(--border-radius, 4px);
  background: var(--color-input-background, #fff); color: var(--color-input-text, #222);
}
input[type="checkbox"] { width: auto; margin: 0; padding: 0; accent-color: var(--color-primary, #4183c4); }
input:hover, select:hover { border-color: var(--color-input-border-hover, #aaa); }
input:focus, select:focus { border-color: var(--color-primary, #4183c4); }
.note { margin: 0; color: var(--color-text-light, #555); }
.error { color: var(--color-red, #c00); }
.error[hidden] { display: none; }
.actions {
  display: flex; gap: var(--button-spacing, 6px); justify-content: flex-end;
  margin: 0 -16px; padding: 12px 16px 0; border-top: 1px solid var(--color-secondary, #ddd);
}
button {
  font: inherit; font-size: 12px; padding: 6px 10px; cursor: pointer; border-radius: var(--border-radius, 4px);
  border: 1px solid var(--color-light-border, #0000001d); background: var(--color-button, #f4f4f5); color: var(--color-text-light, #555);
}
button:hover, button:focus { color: var(--color-text, #222); background: var(--color-hover, #e4e4e4aa); border-color: var(--color-secondary-dark-2, #bbb); }
button[type="submit"] { border-color: transparent; background: var(--color-primary, #4183c4); color: var(--color-primary-contrast, #fff); }
button[type="submit"]:hover, button[type="submit"]:focus { background: var(--color-primary-hover, #1678c2); color: var(--color-primary-contrast, #fff); }
.sites:focus { outline: none; }
.sites ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.sites li { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.sites li span { min-width: 0; overflow-wrap: anywhere; }
.forget { align-self: flex-start; }
.field .forget + .hint { margin-top: 2px; }
`;
}
