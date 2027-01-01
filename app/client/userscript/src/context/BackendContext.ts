import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import StreamEventGuard from "@forgejo-ask/shared/StreamEventGuard";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import AskClient from "../backend/AskClient";
import CacheClearResultGuard from "../backend/CacheClearResultGuard";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import CapabilitiesGuard from "../backend/CapabilitiesGuard";
import ProtocolVersionCheck from "../backend/ProtocolVersionCheck";
import QuestionBodyBuilder from "../backend/QuestionBodyBuilder";
import RepoCacheClient from "../backend/RepoCacheClient";
import ResolveClient from "../backend/ResolveClient";
import SseParser from "../backend/SseParser";
import TrustedSiteTransport from "../backend/TrustedSiteTransport";
import ResolveQueue from "../threads/ResolveQueue";
import type AppRuntime from "./AppRuntime";
import type StorageContext from "./StorageContext";

/** The local backend's clients, over the platform's transport. */
export default class BackendContext {
  private _transport: TrustedSiteTransport | undefined;
  private _askClient: AskClient | undefined;
  private _capabilitiesClient: CapabilitiesClient | undefined;
  private _repoCacheClient: RepoCacheClient | undefined;
  private _resolves: ResolveQueue | undefined;

  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _storage: StorageContext,
  ) {}

  /** The clients' only way to the backend; it refuses while the site isn't trusted. */
  public get transport(): TrustedSiteTransport {
    if (this._transport === undefined) {
      const backendTransport = this._runtime.platform.backendTransport;
      this._transport = new TrustedSiteTransport(this._storage.siteTrust, backendTransport);
    }

    return this._transport;
  }

  public get askClient(): AskClient {
    if (this._askClient === undefined) {
      const toolCalls = new ToolCallGuard();
      const events = new StreamEventGuard(this._storage.modeGuard, toolCalls);
      const sseParser = new SseParser(events);
      const bodies = new QuestionBodyBuilder(this._runtime.origin);
      const protocolCheck = new ProtocolVersionCheck(AskProtocol.VERSION, this._runtime.platform.product);
      this._askClient = new AskClient(this._storage.settings, this.transport, sseParser, bodies, protocolCheck);
    }

    return this._askClient;
  }

  public get capabilitiesClient(): CapabilitiesClient {
    if (this._capabilitiesClient === undefined) {
      const targetKinds = new TargetKindGuard();
      const guard = new CapabilitiesGuard(this._storage.modeGuard, targetKinds);
      this._capabilitiesClient = new CapabilitiesClient(this._storage.settings, this.transport, guard, this._runtime.origin);
    }

    return this._capabilitiesClient;
  }

  public get repoCacheClient(): RepoCacheClient {
    if (this._repoCacheClient === undefined) {
      const guard = new CacheClearResultGuard();
      this._repoCacheClient = new RepoCacheClient(this._storage.settings, this.transport, guard, this._runtime.origin);
    }

    return this._repoCacheClient;
  }

  /** Resolved threads whose backend session still has to be deleted. */
  public get resolves(): ResolveQueue {
    if (this._resolves === undefined) {
      const client = new ResolveClient(this._storage.settings, this.transport);
      this._resolves = new ResolveQueue(this._storage.browser, client);
    }

    return this._resolves;
  }
}
