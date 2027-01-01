import type ForgejoInstanceDto from "../../src/forgejo/ForgejoInstanceDto";
import ForgejoInstances from "../../src/forgejo/ForgejoInstances";

/** One instance at `ORIGIN`, cloned from `url` (`file://…` in the git tests), and any further ones. */
export default class CreateForgejoInstances {
  public static readonly ORIGIN = "http://localhost:3000";
  /** The key of `spike/demo` on that instance. */
  public static readonly REPO = "http://localhost:3000/spike/demo";

  public run(url = CreateForgejoInstances.ORIGIN, others: ForgejoInstanceDto[] = []): ForgejoInstances {
    return new ForgejoInstances([{ origin: CreateForgejoInstances.ORIGIN, url }, ...others]);
  }
}
