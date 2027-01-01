import OriginList from "../../src/trust/OriginList";
import OriginListGuard from "../../src/trust/OriginListGuard";
import SiteTrust from "../../src/trust/SiteTrust";
import ValueStore from "../settings/ValueStore";

/** The trust check of a page on `HERE`, over in-memory storage; the site isn't trusted unless a test trusts it. */
export default class CreateSiteTrust {
  public static readonly HERE = "https://codeberg.org";
  public static readonly ELSEWHERE = "http://localhost:3000";

  public run(values = new ValueStore(), origin = CreateSiteTrust.HERE): SiteTrust {
    const guard = new OriginListGuard();
    const trusted = new OriginList(values, SiteTrust.TRUSTED_KEY, guard);
    const off = new OriginList(values, SiteTrust.OFF_KEY, guard);
    const purges = new OriginList(values, SiteTrust.PURGE_KEY, guard);
    return new SiteTrust(origin, trusted, off, purges);
  }
}
