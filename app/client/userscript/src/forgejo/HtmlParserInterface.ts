/** Turns an HTML string into a document that can be queried but runs no script. */
export default interface HtmlParserInterface {
  parse(html: string): Document;
}
