import type DomNodeDto from "./DomNodeDto";

/** Finds a node inside the shadow root of the element with the given class, in the debugger's view of a page. */
export default class FindDomNode {
  public constructor(private readonly _hostClass: string) {}

  public input(root: DomNodeDto, type: string): number | undefined {
    const nodes = this.inShadowRoot(root);
    const input = nodes.find((node) => node.nodeName === "INPUT" && this.attribute(node, "type") === type);
    return input?.nodeId;
  }

  /** The element with `role="dialog"`. */
  public dialog(root: DomNodeDto): number | undefined {
    const nodes = this.inShadowRoot(root);
    const dialog = nodes.find((node) => this.attribute(node, "role") === "dialog");
    return dialog?.nodeId;
  }

  private inShadowRoot(root: DomNodeDto): DomNodeDto[] {
    const host = this.all(root).find((node) => this.attribute(node, "class") === this._hostClass);
    return (host?.shadowRoots ?? []).flatMap((shadow) => this.all(shadow));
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
