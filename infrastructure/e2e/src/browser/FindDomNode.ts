import type DomNodeDto from "./DomNodeDto";

/** Finds an input inside the shadow root of the element with the given class, in the debugger's view of a page. */
export default class FindDomNode {
  public constructor(private readonly _hostClass: string) {}

  public input(root: DomNodeDto, type: string): number | undefined {
    const host = this.all(root).find((node) => this.attribute(node, "class") === this._hostClass);
    const nodes = (host?.shadowRoots ?? []).flatMap((shadow) => this.all(shadow));
    const input = nodes.find((node) => node.nodeName === "INPUT" && this.attribute(node, "type") === type);
    return input?.nodeId;
  }

  /** The node and everything below it, but nothing in other shadow roots. */
  private all(node: DomNodeDto): DomNodeDto[] {
    const children = node.children ?? [];
    return [node, ...children.flatMap((child) => this.all(child))];
  }

  private attribute(node: DomNodeDto, name: string): string | undefined {
    const attributes = node.attributes ?? [];
    const index = attributes.findIndex((text, position) => position % 2 === 0 && text === name);
    return index === -1 ? undefined : attributes[index + 1];
  }
}
