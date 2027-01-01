import ThreadPageUrl from "../../src/threads/ThreadPageUrl";
import ThreadTargetReader from "../../src/threads/ThreadTargetReader";
import AskTargetLabel from "../../src/ui/AskTargetLabel";
import OpenThreadsViewFactory from "../../src/ui/OpenThreadsViewFactory";
import PageProfiles from "../../src/ui/PageProfiles";
import ThreadScopeTitle from "../../src/ui/ThreadScopeTitle";
import ThreadTimeLabel from "../../src/ui/ThreadTimeLabel";

/** The view factory with the labels of each page kind, as the settings UI context builds it. */
export default class CreateOpenThreadsViewFactory {
  public run(): OpenThreadsViewFactory {
    const labels = {
      pr: new AskTargetLabel(PageProfiles.PR),
      commit: new AskTargetLabel(PageProfiles.COMMIT),
      file: new AskTargetLabel(PageProfiles.FILE),
    };
    return new OpenThreadsViewFactory(labels, new ThreadTargetReader(), new ThreadScopeTitle(), new ThreadPageUrl(), new ThreadTimeLabel());
  }
}
