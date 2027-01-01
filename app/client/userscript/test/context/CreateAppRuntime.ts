import { parseHTML } from "linkedom";
import type AppRuntime from "../../src/context/AppRuntime";
import SiteTrust from "../../src/trust/SiteTrust";
import DOMParser from "../forgejo/DOMParser";
import GmPlatform from "../../src/gm/GmPlatform";
import Gm from "../gm/Gm";
import WebStorage from "../storage/WebStorage";
import Timer from "../timing/Timer";
import Observer from "../ui/Observer";
import ResizeObserver from "../ui/ResizeObserver";
import Fetch from "./Fetch";

/**
 * A runtime that reaches nothing outside the test: an empty linkedom page outside any repository, a
 * `fetch` that refuses, a `setTimeout` that never fires, stub `MutationObserver`,
 * `ResizeObserver` and `DOMParser` classes and the userscript manager in memory, which trusts the page's site
 * and sends no request. `overrides` replaces any field; a test that looks at the requests to the
 * backend gives its own `platform`.
 */
export default class CreateAppRuntime {
  public static readonly ORIGIN = "http://localhost:3000";

  public run(overrides: Partial<AppRuntime> = {}): AppRuntime {
    const { window, document } = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>");
    const refusing = new Fetch();
    const fetch = overrides.fetch ?? ((input) => refusing.run(input));
    const gm = new Gm();
    const trusted = JSON.stringify([CreateAppRuntime.ORIGIN]);
    gm.values.set(SiteTrust.TRUSTED_KEY, trusted);
    return {
      window,
      document,
      pathname: "/explore/repos",
      origin: CreateAppRuntime.ORIGIN,
      reload: CreateAppRuntime.never,
      localStorage: new WebStorage(),
      fetch,
      setTimeout: CreateAppRuntime.never,
      MutationObserver: Observer,
      ResizeObserver,
      DOMParser,
      platform: new GmPlatform(gm.api(), new Timer()),
      ...overrides,
    };
  }

  private static never(): number {
    return 0;
  }
}
