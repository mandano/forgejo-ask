import type PanelInterface from "../../src/ui/PanelInterface";
import type PanelViewDto from "../../src/ui/PanelViewDto";

export default class Panel implements PanelInterface {
  public visible = false;
  public minimized = false;
  public input = "";
  public cleared = 0;
  public readonly anchors: (Element | undefined)[] = [];
  public readonly views: PanelViewDto[] = [];

  public show(anchor: Element | undefined): void {
    this.visible = true;
    this.minimized = false;
    this.anchors.push(anchor);
  }

  public hide(): void {
    this.visible = false;
  }

  public isExpanded(): boolean {
    return this.visible && !this.minimized;
  }

  public clear(): void {
    this.cleared++;
    this.input = "";
  }

  public render(view: PanelViewDto): void {
    this.views.push(view);
  }

  public setInput(text: string): void {
    this.input = text;
  }

  public lastView(): PanelViewDto {
    const view = this.views.at(-1);
    if (view === undefined) {
      throw new Error("nothing was rendered");
    }
    return view;
  }
}
