import FileContentLoader from "../../src/request/FileContentLoader";
import FileLineSource from "../../src/request/FileLineSource";
import TextFileGet from "../forgejo/TextFileGet";
import CreateFileLocation from "./CreateFileLocation";

/** The lines of `src/lib/math.ts` as the raw URL serves it: `false` for a file that can't be sent, nothing for a failed load. */
export default class CreateFileLineSource {
  public run(text: string | false | undefined): FileLineSource {
    const files: Record<string, string | false> = text === undefined ? {} : { [CreateFileLocation.RAW_URL]: text };
    const location = new CreateFileLocation().run();
    const loader = new FileContentLoader(new TextFileGet(files), location, 1000);
    return new FileLineSource(loader, location.path);
  }
}
