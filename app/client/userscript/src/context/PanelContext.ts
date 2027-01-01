import CommentRowFinder from "../forgejo/CommentRowFinder";
import CodeSpanMatcher from "../markdown/CodeSpanMatcher";
import DelimiterMatcher from "../markdown/DelimiterMatcher";
import EscapeMatcher from "../markdown/EscapeMatcher";
import FenceReader from "../markdown/FenceReader";
import HeadingReader from "../markdown/HeadingReader";
import InlineParser from "../markdown/InlineParser";
import LinkMatcher from "../markdown/LinkMatcher";
import LinkUrlGuard from "../markdown/LinkUrlGuard";
import ListMarkerReader from "../markdown/ListMarkerReader";
import ListReader from "../markdown/ListReader";
import MarkdownParser from "../markdown/MarkdownParser";
import ParagraphReader from "../markdown/ParagraphReader";
import QuoteReader from "../markdown/QuoteReader";
import RuleReader from "../markdown/RuleReader";
import TableReader from "../markdown/TableReader";
import TableRowSplitter from "../markdown/TableRowSplitter";
import Poller from "../timing/Poller";
import WindowTimer from "../timing/WindowTimer";
import AskPanel from "../ui/AskPanel";
import CommentFormWatcher from "../ui/CommentFormWatcher";
import DiffResizeWatcher from "../ui/DiffResizeWatcher";
import InlineRenderer from "../ui/InlineRenderer";
import MarkdownRenderer from "../ui/MarkdownRenderer";
import OcticonBuilder from "../ui/OcticonBuilder";
import PanelBuilder from "../ui/PanelBuilder";
import type PanelElementsDto from "../ui/PanelElementsDto";
import PanelHeight from "../ui/PanelHeight";
import PanelMinimizer from "../ui/PanelMinimizer";
import PanelPlacer from "../ui/PanelPlacer";
import PanelPosition from "../ui/PanelPosition";
import PanelScrollWatcher from "../ui/PanelScrollWatcher";
import PanelYielder from "../ui/PanelYielder";
import RequestDetails from "../ui/RequestDetails";
import RequestFormatter from "../ui/RequestFormatter";
import ToolCallLabel from "../ui/ToolCallLabel";
import ToolCallList from "../ui/ToolCallList";
import TurnRenderer from "../ui/TurnRenderer";
import type AppContext from "./AppContext";
import ControllerContext from "./ControllerContext";

/** The private panel with its parts, and the watchers that keep it at its line and off Forgejo's comment forms. */
export default class PanelContext {
  private _elements: PanelElementsDto | undefined;
  private _placer: PanelPlacer | undefined;
  private _minimizer: PanelMinimizer | undefined;
  private _panel: AskPanel | undefined;
  private _commentForms: CommentFormWatcher | undefined;
  private _resizes: DiffResizeWatcher | undefined;
  private _scrolls: PanelScrollWatcher | undefined;

  public constructor(private readonly _app: AppContext) {}

  public get panel(): AskPanel {
    if (this._panel === undefined) {
      const document = this._app.runtime.document;
      const markdown = this.markdown();
      const toolLabel = new ToolCallLabel();
      const tools = new ToolCallList(document, toolLabel);
      const requestFormatter = new RequestFormatter();
      const requests = new RequestDetails(document, requestFormatter);
      const turns = new TurnRenderer(document, markdown, tools, requests);
      this._panel = new AskPanel(document, this.elements, this.placer, this._app.storage.modeGuard, turns, this.minimizer);
    }

    return this._panel;
  }

  /** Waits for a comment form as long as "Promote to comment" does. */
  public get commentForms(): CommentFormWatcher {
    if (this._commentForms === undefined) {
      const rows = new CommentRowFinder();
      const timer = new WindowTimer(this._app.runtime.setTimeout);
      const poller = new Poller(timer, ControllerContext.COMMENT_FORM_POLL_MILLISECONDS, ControllerContext.COMMENT_FORM_POLL_ATTEMPTS);
      const yielder = new PanelYielder(this.minimizer, this.placer);
      this.minimizer.listen(yielder);
      this._commentForms = new CommentFormWatcher(rows, poller, yielder);
    }

    return this._commentForms;
  }

  public get resizes(): DiffResizeWatcher {
    if (this._resizes === undefined) {
      this._resizes = new DiffResizeWatcher(this._app.runtime.ResizeObserver, this.placer);
    }

    return this._resizes;
  }

  public get scrolls(): PanelScrollWatcher {
    if (this._scrolls === undefined) {
      this._scrolls = new PanelScrollWatcher(this._app.runtime.window, this.placer);
    }

    return this._scrolls;
  }

  private get elements(): PanelElementsDto {
    if (this._elements === undefined) {
      const document = this._app.runtime.document;
      const octicons = new OcticonBuilder(document);
      const builder = new PanelBuilder(document, octicons);
      this._elements = builder.build();
    }

    return this._elements;
  }

  private get placer(): PanelPlacer {
    if (this._placer === undefined) {
      const position = new PanelPosition();
      const rows = new CommentRowFinder();
      const height = new PanelHeight(this.elements.root, position);
      this._placer = new PanelPlacer(this.elements.root, this.elements.flip, position, rows, height);
    }

    return this._placer;
  }

  private get minimizer(): PanelMinimizer {
    if (this._minimizer === undefined) {
      this._minimizer = new PanelMinimizer(this.elements);
    }

    return this._minimizer;
  }

  private markdown(): MarkdownRenderer {
    const document = this._app.runtime.document;
    const splitter = new TableRowSplitter();
    const markers = new ListMarkerReader();
    const blockReaders = [
      new FenceReader(),
      new HeadingReader(),
      new RuleReader(),
      new TableReader(splitter),
      new QuoteReader(),
      new ListReader(markers),
    ];
    const paragraphs = new ParagraphReader(blockReaders);
    const parser = new MarkdownParser(blockReaders, paragraphs);
    const urls = new LinkUrlGuard();
    const inlineParser = new InlineParser([
      new EscapeMatcher(),
      new CodeSpanMatcher(),
      new LinkMatcher(urls),
      new DelimiterMatcher("**", "strong", false),
      new DelimiterMatcher("__", "strong", true),
      new DelimiterMatcher("*", "emphasis", false),
      new DelimiterMatcher("_", "emphasis", true),
    ]);
    const inline = new InlineRenderer(document, inlineParser);
    return new MarkdownRenderer(document, parser, inline);
  }
}
