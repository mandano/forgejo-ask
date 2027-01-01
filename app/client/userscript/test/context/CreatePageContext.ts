import type AppRuntime from "../../src/context/AppRuntime";
import AppContextLoader from "../../src/context/AppContextLoader";
import type PageContext from "../../src/context/PageContext";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateAppRuntime from "./CreateAppRuntime";

/** The page context of a PR's "Files changed" page (`/spike/demo/pulls/1/files`), or of the page `overrides` describe. */
export default class CreatePageContext {
  public static readonly PR_PATH = "/spike/demo/pulls/1/files";

  public run(overrides: Partial<AppRuntime> = {}): PageContext {
    const createPage = new CreateDiffPage();
    const document = createPage.run();
    const createRuntime = new CreateAppRuntime();
    const runtime = createRuntime.run({ document, pathname: CreatePageContext.PR_PATH, ...overrides });
    const loader = new AppContextLoader(runtime);
    const context = loader.load();
    const page = context.page;
    if (page === undefined) {
      throw new Error("the fixture should give a page context");
    }

    return page;
  }
}
