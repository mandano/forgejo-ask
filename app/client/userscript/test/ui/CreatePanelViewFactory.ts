import AskTargetLabel from "../../src/ui/AskTargetLabel";
import PageProfiles from "../../src/ui/PageProfiles";
import ModeLabels from "../../src/ui/ModeLabels";
import OutageLabels from "../../src/ui/OutageLabels";
import PanelViewFactory from "../../src/ui/PanelViewFactory";
import type CreateThreadModes from "../app/CreateThreadModes";
import CreateModelViewFactory from "./CreateModelViewFactory";

/** A `PanelViewFactory` over the modes and models of a `CreateThreadModes` setup. */
export default class CreatePanelViewFactory {
  public run(setup: ReturnType<CreateThreadModes["run"]>, profile = PageProfiles.PR): PanelViewFactory {
    const models = new CreateModelViewFactory().run(setup);
    const modeLabels = new ModeLabels(new OutageLabels());
    return new PanelViewFactory(new AskTargetLabel(profile), setup.modes, modeLabels, models, profile);
  }
}
