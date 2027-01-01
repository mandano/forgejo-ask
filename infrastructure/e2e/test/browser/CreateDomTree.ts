import type DomNodeDto from "../../src/browser/DomNodeDto";

/** A page with an input of its own, and a host whose shadow root holds a url and a password input. */
export default class CreateDomTree {
  public static readonly HOST_CLASS = "popup-host";
  public static readonly PASSWORD_ID = 6;

  public run(): DomNodeDto {
    const url: DomNodeDto = { nodeId: 5, nodeName: "INPUT", attributes: ["type", "url"] };
    const password: DomNodeDto = { nodeId: CreateDomTree.PASSWORD_ID, nodeName: "INPUT", attributes: ["autocomplete", "off", "type", "password"] };
    const shadow: DomNodeDto = { nodeId: 4, nodeName: "#document-fragment", children: [{ nodeId: 7, nodeName: "FORM", children: [url, password] }] };
    const host: DomNodeDto = { nodeId: 3, nodeName: "DIV", attributes: ["class", CreateDomTree.HOST_CLASS], shadowRoots: [shadow] };
    const pageInput: DomNodeDto = { nodeId: 2, nodeName: "INPUT", attributes: ["type", "search"] };
    return { nodeId: 1, nodeName: "#document", children: [pageInput, host] };
  }
}
