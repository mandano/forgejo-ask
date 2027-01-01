import ModelBaseUrlPolicy from "../../src/models/ModelBaseUrlPolicy";
import ModelCatalogLoader from "../../src/models/ModelCatalogLoader";
import ModelEntryParser from "../../src/models/ModelEntryParser";
import ModelProviders from "../../src/models/ModelProviders";

/** The loader wired as in `AppContextLoader`. */
export default class CreateModelCatalogLoader {
  public run(): ModelCatalogLoader {
    const parser = new ModelEntryParser(new ModelProviders(), new ModelBaseUrlPolicy());
    return new ModelCatalogLoader(parser);
  }
}
