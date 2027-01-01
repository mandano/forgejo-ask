import ThreadRelocation from "../../src/app/ThreadRelocation";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import type LineSourceInterface from "../../src/threads/LineSourceInterface";
import type ThreadRepository from "../../src/threads/ThreadRepository";
import type DiffContextSource from "../request/DiffContextSource";
import CreateThreadLocator from "../threads/CreateThreadLocator";
import type ThreadIndicators from "../ui/ThreadIndicators";

/** A relocation over the lines of a diff, or of another line source. */
export default class CreateThreadRelocation {
  public run(repository: ThreadRepository, source: DiffContextSource, indicators: ThreadIndicators): ThreadRelocation {
    const locator = new CreateThreadLocator().run(source);
    return new ThreadRelocation(repository, locator, new AskTargetMatcher(), indicators);
  }

  public runOn(repository: ThreadRepository, lines: LineSourceInterface, indicators: ThreadIndicators): ThreadRelocation {
    const locator = new CreateThreadLocator().runOn(lines);
    return new ThreadRelocation(repository, locator, new AskTargetMatcher(), indicators);
  }
}
