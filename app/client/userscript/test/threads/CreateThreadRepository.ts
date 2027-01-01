import Clock from "@forgejo-ask/shared/test/Clock";
import BrowserStorage from "../../src/storage/BrowserStorage";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import type PageLocationDto from "../../src/forgejo/PageLocationDto";
import LineContentGuard from "../../src/threads/LineContentGuard";
import ThreadGuard from "../../src/threads/ThreadGuard";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadKey from "../../src/threads/ThreadKey";
import ThreadRepository from "../../src/threads/ThreadRepository";
import ThreadStore from "../../src/threads/ThreadStore";
import ThreadTargetReader from "../../src/threads/ThreadTargetReader";
import WebStorage from "../storage/WebStorage";

/** A repository for PR spike/demo#1, or another page, over in-memory `localStorage`. */
export default class CreateThreadRepository {
  public static readonly PR: PageLocationDto = { kind: "pr", owner: "spike", repo: "demo", number: 1 };

  public run(storage = new WebStorage(), time = "2026-12-13T10:00:00.000Z", location = CreateThreadRepository.PR): ThreadRepository {
    const modeRule = new ThreadModeRule();
    const store = new ThreadStore(new BrowserStorage(storage), new ThreadGuard(new AskModeGuard(), modeRule, new LineContentGuard(), new ToolCallGuard()));
    const clock = new Clock(new Date(time));
    return new ThreadRepository(store, new ThreadKey(), location, clock, modeRule, new ThreadTargetReader());
  }
}
