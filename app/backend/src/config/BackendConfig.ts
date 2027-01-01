import type AskMode from "@forgejo-ask/shared/AskMode";
import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type ModelCatalog from "../models/ModelCatalog";

type BackendConfig = {
  /** Listen address: `127.0.0.1`, or `0.0.0.0` inside a container that publishes the port on the host's loopback only. */
  host: string;
  port: number;
  secret: string;
  /** The Forgejo instances whose pages may call the backend, with their clone URLs and tokens. */
  forgejo: ForgejoInstances;
  /** The models a request may pick, and the default; from `FORGEJO_ASK_MODELS`. */
  models: ModelCatalog;
  maxBodyBytes: number;
  /** The mode of a request that names none. Always one of `modes`. */
  defaultMode: AskMode;
  /** The modes a request may ask for; any other gets `400`. */
  modes: AskMode[];
  /** Holds the repo cache, the PR worktrees and the session records of the `checkout` mode. */
  dataDir: string;
  /** Days after its last use that a repository clone the reviewer chose to keep is deleted. */
  repoCacheDays: number;
  /**
   * Days after its last question that an agent session nobody resolved is deleted: its transcript,
   * record and worktree. A follow-up after that starts a new session with the thread's history.
   */
  sessionDays: number;
  /** Absolute folders searched for local clones (`checkout` borrows their objects); empty to search none. */
  localRoots: string[];
  /** Whether the log names each question's target, sizes, tool calls and outcome; never the texts themselves. */
  audit: boolean;
};

export default BackendConfig;
