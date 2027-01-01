import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import Clock from "@forgejo-ask/shared/test/Clock";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import SessionRecordGuard from "../../src/sessions/SessionRecordGuard";
import SessionRegistry from "../../src/sessions/SessionRegistry";
import SessionTargetGuard from "../../src/sessions/SessionTargetGuard";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

/** A registry on real files in `dataDir`, stamping `lastUsedAt` from the given clock (`START` by default). */
export default class CreateSessionRegistry {
  public static readonly START = new Date("2026-12-20T10:00:00.000Z");

  public run(dataDir: string, clock = new Clock(CreateSessionRegistry.START)): SessionRegistry {
    const guard = new SessionRecordGuard(new AskModeGuard(), new SessionTargetGuard(new RefKindGuard()), new CreateForgejoInstances().run());
    return new SessionRegistry(new NodeFileSystem(), new DataPaths(dataDir), guard, clock);
  }
}
