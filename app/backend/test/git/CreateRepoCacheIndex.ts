import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import SystemClock from "@forgejo-ask/shared/SystemClock";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import RepoCacheIndex from "../../src/git/RepoCacheIndex";
import RepoCacheRecordGuard from "../../src/git/RepoCacheRecordGuard";

/** A `RepoCacheIndex` on real files, with its records below `dataDir`. */
export default class CreateRepoCacheIndex {
  public run(dataDir: string, clock: ClockInterface = new SystemClock()): RepoCacheIndex {
    const paths = new DataPaths(dataDir);
    return new RepoCacheIndex(new NodeFileSystem(), paths, new RepoCacheRecordGuard(), clock);
  }
}
