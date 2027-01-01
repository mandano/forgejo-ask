import ModelLabels from "../../src/ui/ModelLabels";
import ModelViewFactory from "../../src/ui/ModelViewFactory";
import OutageLabels from "../../src/ui/OutageLabels";
import type CreateThreadModes from "../app/CreateThreadModes";

/** A `ModelViewFactory` over the modes and models of a `CreateThreadModes` setup. */
export default class CreateModelViewFactory {
  public run(setup: ReturnType<CreateThreadModes["run"]>): ModelViewFactory {
    const labels = new ModelLabels(new OutageLabels());
    return new ModelViewFactory(setup.modes, setup.models, labels);
  }
}
