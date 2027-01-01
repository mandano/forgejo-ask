import ThreadLifecycle from "../../src/app/ThreadLifecycle";
import type ThreadRepository from "../../src/threads/ThreadRepository";
import ResolveQueue from "../threads/ResolveQueue";
import CreateThreadContentCapture from "./CreateThreadContentCapture";

/** A lifecycle over the given repository, capturing line content from `CreateDiff`. */
export default class CreateThreadLifecycle {
  public run(repository: ThreadRepository, resolves = new ResolveQueue()): ThreadLifecycle {
    const capture = new CreateThreadContentCapture().run(repository);
    return new ThreadLifecycle(repository, resolves, capture);
  }
}
