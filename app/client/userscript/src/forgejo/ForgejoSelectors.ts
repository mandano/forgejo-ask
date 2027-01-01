/**
 * Every Forgejo DOM selector and DOM-derived value the userscript relies on (checked against Forgejo 15.0.11).
 * A Forgejo upgrade should only need changes in this file.
 */
export default class ForgejoSelectors {
  /** Never replaced; "Show more", "Load diff" and context expansion all happen inside it. */
  public static readonly DIFF_ROOT = "#diff-file-boxes";
  /**
   * The actions of the bar above the file list (whitespace, view options, "Review"). Taken from
   * Forgejo's `templates/repo/diff/box.tmpl`; when it's missing, the PR button goes above `DIFF_ROOT`.
   */
  public static readonly DIFF_TOOLBAR_ACTIONS = ".diff-detail-box .diff-detail-actions";
  public static readonly FILE_BOX = ".diff-file-box[data-new-filename]";
  public static readonly FILE_HEADER = "h4.diff-file-header";
  public static readonly FILE_HEADER_ACTIONS = ".diff-file-header-actions";
  public static readonly CODE_TABLE = "table.chroma";
  public static readonly FILE_NEW_NAME_ATTRIBUTE = "data-new-filename";
  public static readonly FILE_OLD_NAME_ATTRIBUTE = "data-old-filename";

  /** One row of the code table; `data-line-type` is `tag`, `same`, `add` or `del`. */
  public static readonly ROW = "tr[data-line-type]";
  public static readonly ROW_TYPE_ATTRIBUTE = "data-line-type";
  public static readonly ROW_TYPE_DELETED = "del";
  public static readonly ROW_TYPE_HUNK_HEADER = "tag";

  /** Code cells; split view has `.lines-code-old` and `.lines-code-new` in the same row. */
  public static readonly CODE_CELL = "td.lines-code";
  public static readonly CODE_CELL_OLD_CLASS = "lines-code-old";
  public static readonly CODE_CELL_NEW_CLASS = "lines-code-new";
  public static readonly OLD_LINE_NUMBER_CELL = "td.lines-num-old";
  public static readonly NEW_LINE_NUMBER_CELL = "td.lines-num-new";
  /** Never use the `nl-*` / `ol-*` classes: expanded rows get `nl-0 ol-0`. */
  public static readonly LINE_NUMBER_ATTRIBUTE = "data-line-num";

  /**
   * Forgejo's own "+" comment button, only rendered for signed-in users. `data-side` is `left` or
   * `right` and `data-idx` the line number on that side, the same pair as our line anchor.
   */
  public static readonly COMMENT_BUTTON = "button.add-code-comment";
  public static readonly COMMENT_BUTTON_SIDE_ATTRIBUTE = "data-side";
  public static readonly COMMENT_BUTTON_LINE_ATTRIBUTE = "data-idx";
  /**
   * The row Forgejo inserts after a code row for its comment form or conversation. Split view has one
   * cell per side; unified view one cell with both classes.
   */
  public static readonly COMMENT_ROW = "tr.add-comment";
  public static readonly COMMENT_CELL_LEFT = ".add-comment-left";
  public static readonly COMMENT_CELL_RIGHT = ".add-comment-right";
  /** The text box of a new comment form and of a conversation's reply form. */
  public static readonly COMMENT_TEXTAREA = 'textarea[name="content"]';
  /** Opens the hidden reply form of an existing conversation; "+" does nothing on such a line. */
  public static readonly REPLY_BUTTON = "button.comment-form-reply";

  /** On the PR's conversation page (`/{owner}/{repo}/pulls/{n}`): the title heading. */
  public static readonly PR_TITLE = "#issue-title-display h1";
  /** The `#17` inside the title heading. */
  public static readonly PR_TITLE_NUMBER = ".index";
  /** The hidden raw Markdown of the description, kept by Forgejo for its edit form. */
  public static readonly PR_DESCRIPTION = ".timeline-item.comment.first .raw-content";

  /**
   * On a commit page (`/{owner}/{repo}/commit/{sha}`), links that hold the commit's full sha even when
   * the URL holds a short one: "Browse source" (`/{owner}/{repo}/src/commit/{sha}`) in the header, and
   * "Download diff file" (`/{owner}/{repo}/commit/{sha}.diff`) in the bar above the files. Both are
   * there for signed-out visitors too; the notes form is not, and its `action` keeps the URL's short sha.
   * A commit opened in a PR's "Commits" tab (`/{owner}/{repo}/pulls/{n}/commits/{sha}`) has neither; there
   * the commit's own sha label is a link. Only inside `#diff-commit-header`, which that page alone has:
   * on a plain commit page the linked sha labels are the parents.
   */
  public static readonly COMMIT_SHA_LINKS =
    '.commit-header-buttons a[href*="/src/commit/"], .diff-detail-actions a[download][href$=".diff"], #diff-commit-header .commit-header-row a.sha[href*="/commit/"]';
  /** The first line of the message; its `title` holds the plain text. */
  public static readonly COMMIT_SUMMARY = ".commit-header .commit-summary";
  /** The rest of the message; missing when the message has only a title. */
  public static readonly COMMIT_BODY = ".commit-header pre.commit-body";

  /**
   * On a file view (`/{owner}/{repo}/src/{branch|tag|commit}/{ref}/{path}`), the box with the file's
   * header and content. Nothing in it loads later. A folder's README is shown in the same kind of box,
   * as `#readme`, on a folder's page; it is not the page's file.
   */
  public static readonly FILE_VIEW_BOX = ".non-diff-file-content:not(#readme)";
  public static readonly FILE_VIEW_HEADER = "h4.file-header";
  public static readonly FILE_VIEW_ACTIONS = ".file-actions";
  /**
   * Links in the file header that hold the full sha and the path: "Permalink"
   * (`/{owner}/{repo}/src/commit/{sha}/{path}`) on a branch or tag view, "Raw"
   * (`/{owner}/{repo}/raw/commit/{sha}/{path}`) on a commit view. A commit view opened with a short sha
   * has only that short sha in its links, and nowhere a full one.
   */
  public static readonly FILE_VIEW_SHA_LINKS = '.file-actions a[href*="/src/commit/"], .file-actions a[href*="/raw/commit/"]';
  /**
   * Content that can be asked about: code (`.code-view`, also for a file too large to show, which has
   * no numbered rows) or rendered Markdown and other markup. Images and binaries (`.view-raw`) can't.
   */
  public static readonly FILE_VIEW_TEXT = ".file-view.code-view, .file-view.markup";
  /** A code row's number: `<td class="lines-num"><span id="L12" data-line-number="12">`. The code cell is `CODE_CELL`. */
  public static readonly FILE_VIEW_ROW = "tr";
  public static readonly FILE_VIEW_LINE_NUMBER = "td.lines-num span[data-line-number]";
  public static readonly FILE_VIEW_LINE_NUMBER_ATTRIBUTE = "data-line-number";
}
