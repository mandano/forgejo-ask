# AGENTS.md

Guidelines for agents working on this repository. See `Readme.md` for what it does and how it is run.

The published repository is a copy of the maintainers' one, without its CI workflows (only `.github/` is in it), its git hooks and its plan files. Where this file says that CI does something (the version bumps and release commits, the nightly browser tests and the workflow "Run browser tests", publishing the npm package), that happens in the maintainers' repository. In a clone of the published one, don't look for those files: run the same npm scripts yourself.

## Project layout

- `app/`: the deliverables and the code they share, each an npm workspace. The root keeps only repository-wide configuration and `infrastructure/`.
- `app/backend/`: local Node.js service (REST API under `/v1`, answers streamed as SSE) that calls the Claude API. It listens on `127.0.0.1` only.
  - `app/backend/src/service/`: the installed service: the systemd unit generator (`units.mjs`), and the `Containerfile` and the `forgejo-ask` command (`forgejo-ask.sh`), which the npm package carries. `trial.sh` and `trial/` run the same two containers in the terminal for `install.sh --try`, which stores nothing and needs no systemd. They are here and not under `infrastructure/`, so a change to them releases the backend.
- `install.sh`: installs the backend from that npm package on a user's machine, or tries it out (`--try`). Its `fetch` and `verify_package` functions and its `cosign_image` are the same as the ones in `forgejo-ask.sh`, and a test compares them; its other tests are in `infrastructure/scripts/install/`. Check the scripts with ShellCheck after a change: `podman run --rm --volume "$PWD:/mnt:ro" docker.io/koalaman/shellcheck:stable install.sh app/backend/src/service/forgejo-ask.sh app/backend/src/service/trial.sh`.
- `app/client/`: everything that runs in the browser and talks to the backend. The folder only groups workspaces and has no `package.json`.
  - `app/client/userscript/`: Violentmonkey/Tampermonkey script for Forgejo's "Files changed" page. It is bundled into one `.user.js` file.
  - `app/client/extension/`: the browser extensions, as three workspaces. The folder itself has no `package.json`.
    - `app/client/extension/common/` (`@forgejo-ask/extension`): everything the Firefox and Chrome extensions share: the entry points (content script, background, toolbar menu, options page), the adapters for the browser's APIs, the shared part of the manifest and the build (`src/build/`). It imports the userscript's code by package name.
    - `app/client/extension/chrome/` (`chrome-extension`), `app/client/extension/firefox/` (`firefox-extension`): only what is one browser's: its manifest part and its `build.ts`, which writes the loadable folder `dist/` (`npm run build:extensions`). `npm run package:chrome-extension` and `package:firefox-extension` build and zip it into `artifacts/`; the Firefox one runs `web-ext lint` first, and `package:firefox-source` adds the source code Mozilla asks for. `submit:firefox-extension` sends a release to addons.mozilla.org as a version of the listed add-on, with the texts of `app/client/extension/firefox/store-listing.md`. Code both need goes into `app/client/extension/common/`.
- `app/shared/`: types used by both sides, such as the question body, the route templates and the stream events.
- `infrastructure/`: everything that builds, runs or checks the deliverables but isn't one.
  - `infrastructure/containerfiles/<image>/`: one folder per image, holding its `Containerfile` and `.containerignore`. The build context stays the repository root, so the npm script passes both files (`--file`, `--ignorefile`); podman would otherwise look for `.containerignore` in the root only. `backend/` is the backend's image, `e2e/` the browser tests' job image (raise its `LABEL version` and the `forgejo-ask-e2e:<n>` tag in the npm scripts and in the browser tests' workflow with every change).
  - `infrastructure/scripts/<topic>/`: repository scripts with their `src/` and `test/`, such as `versioning/` for the automatic version bumps, or `npm-package/`, which stages the backend as the npm package `forgejo-ask` (`npm run package:backend`, after `build:backend`) and publishes it. They aren't workspaces and import nothing from `app/`.
  - `infrastructure/e2e/`: the browser tests. `src/` is the harness (Forgejo, the fake Messages API, the backend, the GM shims, the privacy checks), unit-tested in `test/` by `test:units`. `specs/` holds the Playwright specs, run only by `test:e2e`, with their page objects in `specs/pages/`. `fixtures/` holds the files of the test repositories. It isn't a workspace and imports nothing from `app/`: it drives the built userscript, Chrome extension and backend.
  - `infrastructure/e2e/showcase/`: takes the screenshots in `docs/images/` with the same harness (`npm run in-e2e-container -- npm run showcase:screenshots`, not while `test:e2e` runs in the same checkout). It is no test suite. Its answers are written by hand for `fixtures/parcel-shop/`, so keep them true to that code. Take the screenshots again after a change to what they show.
  - `infrastructure/tooling/`: checks on the repository itself, such as the test that every file naming a Node version agrees with `.nvmrc`. It has only a `test/` folder.
- `docs/`: the showcase page, one static `index.html` that loads nothing from other sites, and its images. It links to sections of `Readme.md` by their headings, so change both together.
- `Readme.md` is for users, `CONTRIBUTING.md` for contributors (setup, browser tests, release checklist), and `SECURITY.md` holds the threat model. A change to what the agent can read, what the containers can reach, who can use the backend or where data is kept updates `SECURITY.md` too.
- `LICENSE`, `LICENSE-EXCEPTION.md` and `THIRD-PARTY-NOTICES.md` travel with what is distributed: the extensions' build copies all three into `dist/`, the npm package carries the first two. Anything copied from another project (an icon, a snippet) gets its licence notice in `THIRD-PARTY-NOTICES.md` and a comment where it is used; if the backend ships it, add the file to the npm package too.
- `.github/workflows/`: run on GitHub only, when a release tag is pushed there. `release-backend.yaml` attaches the backend's npm package and its build attestation to a GitHub release, where `install.sh` and `forgejo-ask update` download both and refuse a package the attestation doesn't fit. A change to the workflow's file name, the repository's name or the tags' form breaks that check for every installation, so change `verify_package` with it. Only the backend gets GitHub releases, since the installer uses the latest one. The extensions are packaged locally and uploaded to the browser stores by hand; the userscript isn't released, users build it. Check a change with `podman run --rm --volume "$PWD:/repo:ro" --workdir /repo docker.io/rhysd/actionlint:latest`.
- `.github/ISSUE_TEMPLATE/`: the forms for a new issue on the published repository (a bug report, an idea) and the link for vulnerability reports. The bug report asks for what `CONTRIBUTING.md`, "Reporting a bug", lists, and names the modes as the panel does, so change them together.
- Each part has `src/` and `test/` folders. Tests mirror the `src/` paths.

## Workspaces and dependencies

- `backend`, `userscript`, `chrome-extension`, `firefox-extension`, `@forgejo-ask/extension` and `@forgejo-ask/shared` are npm workspaces, each with its own `package.json`. A deliverable (`backend`, `userscript`, `chrome-extension`, `firefox-extension`) has an unscoped package name, so its release tags read `backend@0.2.1`. A library (`@forgejo-ask/shared`, `@forgejo-ask/extension`) keeps the `@forgejo-ask/` scope and stays at version `0.0.0`, which is what marks it as one. A deliverable's version is the `version` field there. The root `package.json` is private, has no version, and holds the workspace list, the dev tools and the npm scripts everyone uses. There is one `package-lock.json` and one `node_modules`, at the root.
- Add a runtime dependency to the `package.json` of the workspace that uses it (`npm install <pkg> --workspace backend`). Dev tools used across the repository (TypeScript, ESLint, tsx, esbuild, `@types/node`) stay in the root's `devDependencies`. A dev dependency only one workspace uses goes into that workspace's `devDependencies` (`linkedom` for the userscript).
- Import another workspace by its package name, never by a relative path: `import AskProtocol from "@forgejo-ask/shared/AskProtocol";`. `shared`'s `exports` map points `@forgejo-ask/shared/<name>` at `src/<name>.ts` and `@forgejo-ask/shared/test/<name>` at its test doubles; `extension` and `userscript` (`userscript/<name>`) have the same map. ESLint rejects relative imports that leave a workspace, and test doubles imported from a `src/` file.
- The backend bundle keeps npm packages external but bundles `shared` (`--alias:@forgejo-ask/shared=../shared/src` in `app/backend/package.json`'s `build` script).
- Each workspace has its own `build`/`test` scripts; the root scripts (`build:backend`, `build:userscript`, `test:units`, …) keep their names and call them or run across all workspaces. `start:backend`, `start:container` and `build:container` stay at the root, since `.env` and the build context live there.
- A new top-level deliverable becomes a workspace: its folder under `app/` (a client of the backend under `app/client/`) and in the root's `workspaces`, its own `package.json` with the same `engines.node`, and its manifest copied in `infrastructure/containerfiles/backend/Containerfile` (npm checks the lockfile against every workspace). Every workspace that imports another one lists it in its `dependencies` (`"@forgejo-ask/shared": "*"`): the automatic version bumps (`infrastructure/scripts/versioning/Readme.md`) read these entries to bump the deliverables a library is bundled into.

## Versions

The release commits, the tags and the `post-merge` hook below belong to the maintainers' repository. A clone of the published one has neither the hook nor the workflow, so the last two points don't apply there.

- Don't edit a deliverable's `version` field, and don't run `npx changeset version`. Every merge into `main` bumps the patch of each deliverable it changed, in a release commit by CI (or the local `post-merge` hook) with tags (`infrastructure/scripts/versioning/Readme.md`).
- For a minor or major bump, run `npm run in-container -- npx changeset` in the branch, pick the deliverables and the bump, and commit the file it writes. Never name a library (`@forgejo-ask/shared`, `@forgejo-ask/extension`) in a changeset.
- A new library (a workspace that is only bundled into others) must have version `0.0.0`, be a declared dependency of every workspace that imports it, and go into `ignore` in `.changeset/config.json`; otherwise its changes bump nothing. A deliverable can be a dependency too, as `userscript` is of `extension`: it keeps its own releases, and its changes also bump the deliverables that bundle it, here both browser extensions. `WorkspaceDependencies.test.ts` and `ChangesetConfig.test.ts` check both.
- After a merge, pull `main` before creating the next worktree: the release commit lands right after the merge, and a branch from the merge commit alone conflicts on the version lines later.
- Merging locally into `main` runs the `post-merge` hook, which makes a release commit and tags but never pushes. Set `SKIP_VERSION_BUMP=1` for a merge that must not release. Release and tag experiments belong in a separate clone, not a worktree: worktrees share tags with the repository, and `git push --tags` would publish stray ones.

## Node version

- `.nvmrc` holds the project's Node major version (the current LTS). The root `package.json` (`engines.node`, the `@types/node` major and the `in-container` image), every workspace's `engines.node`, the `--target` of `app/backend/package.json`'s `build` script, every `Containerfile` under `infrastructure/containerfiles/`, the installed service's (`app/backend/src/service/Containerfile`, `forgejo-ask.sh`, `trial.sh`, `install.sh`) and the images of the CI workflows must name the same major; the tests in `infrastructure/tooling/test/` fail otherwise. Change them all together.

## Running Node and npm

- Run every `node`, `npm` and `npx` command in the CI image, never with the host's Node or npm: `npm run in-container -- <command>` (in a worktree, `npm --prefix .worktrees/<name> run in-container -- <command>`). The `in-container` script runs it in `docker.io/library/node:<version>-bookworm` with podman, with the repository mounted at the same path and the host's npm cache.
  ```
  npm run in-container -- npm ci
  npm run in-container -- npm run test:units
  npm run in-container -- npx changeset
  ```
- Why: the host's Node and npm may differ from the ones CI uses. A different Node can hide or cause test failures. A different npm rewrites `package-lock.json` differently, which is why `engines.npm` pins the image's npm and `.npmrc` sets `engine-strict`.
- The only `npm` that runs on the host is a launcher that starts podman and nothing else: `npm run in-container`, `npm run in-e2e-container` (the browser tests, see "Browser tests"), `npm run build:e2e-image`, and `npm run sign:firefox-extension` and `npm run submit:firefox-extension`, which first read the signing keys from the desktop keyring (see "Secrets"). A script that has to pass more `podman run` flags to `in-container` sets `IN_CONTAINER_FLAGS`. `git` and `podman` (`build:container`) run on the host too.
- Make your own commits on the host. The `in-container` script passes the host's `git config user.name` and `user.email` into the container (as `GIT_CONFIG_*` variables), so a script that commits or tags inside it, such as the release of the `post-merge` hook, uses your identity.

## Architecture guidelines

The project follows Clean Architecture where practical:
- Keep the core logic free of I/O. Building the context for a question, trimming the diff, thread state rules, storage keys, SSE parsing and request validation go in plain classes that don't import Node's `http`, the Anthropic SDK, `GM_*` APIs or the DOM. Unit-test those classes.
- Hide outer-layer APIs behind interfaces: the Claude API client, `localStorage`, `GM_xmlhttpRequest`, `fetch`, the clock and the file system. The core depends on the interface, and an adapter implements it.
- The userscript is a UI layer too. Keep the DOM code thin: it only finds elements, adds buttons and panels and forwards events. Logic goes into plain classes that can be tested in Node.
- **Keep all Forgejo DOM selectors in one place** (`app/client/userscript/src/forgejo/ForgejoSelectors.ts`). A Forgejo upgrade should only require changes there.
- Privacy is a requirement, not a feature. Nothing may be posted to Forgejo automatically, and the backend keeps a thread's session, transcript and checkout only until the thread is resolved or the session expires. Resolving a thread deletes it everywhere. Any change that keeps data somewhere new must add the matching cleanup.

## Code style

- Prefer default exports for classes and similar constructs. Prefix declarations with `export default` where possible.
- Prefer one class per file.
- Prefer more, simpler files over fewer, more complex ones. Extract special cases into their own small classes instead of adding branches to a general one. A lower file count is not a goal.
- Apply SOLID principles where they improve maintainability and don't add unnecessary complexity.
- Pass collaborators in as constructor dependencies wherever possible, instead of instantiating them inside another class. This keeps them replaceable in tests and wired in one place: the contexts in `app/backend/src/context/` and `app/client/userscript/src/context/`. In both workspaces `main.ts` only collects the globals into an `AppRuntime` and hands it to `AppContextLoader`, which builds `AppContext`; that builds one sub-context per area on first use, each a class with cached getters. A new collaborator goes into the context of its area, not into `main.ts`. The userscript's contexts reach the userscript manager only through `AppRuntime.platform` (`app/client/userscript/src/platform/PlatformInterface.ts`: private storage, the way to the backend, the menu). `GmPlatform` in `src/gm/` implements it, as does `ExtensionPlatform` in `app/client/extension/common/`, and the contexts name no `Gm…` class. In the userscript, no getter may touch the page or the network: side effects belong in `start()`. Creating data objects and value objects (DTOs, results) inside a method is fine.
- Keep classes to a maximum of seven instance attributes where practical. Static attributes don't count toward this limit.
- Prefer default imports when adding new import statements.
- Avoid arrow functions, except for a one-line callback that only forwards to a method (`list.every((item) => this._guard.run(item))`). There it replaces `.bind(...)` and keeps `this`.
- Use constructor parameter properties when applicable.
- Avoid type assertions (`as`, except `as const`). Narrow types instead with `typeof`, `in`, `instanceof` or type guards. This matters most for untrusted input: request bodies, `localStorage` contents and API responses.
- Use `undefined` for "no value" in our own code (optional properties, parameters, fields). Use `null` only where something outside the project requires it, and keep it at that boundary:
  - a DOM API returns it (`querySelector`, `localStorage.getItem`): convert it right where it's called
  - a JSON payload must contain the field, since JSON has no `undefined`
  - checking untrusted data: `typeof x === "object" && x !== null`
- Use `type` for data shapes and `interface` only for OOP contracts. A data shape has only properties (requests, events, thread records). A contract declares methods or getters, or is implemented by a class. Default-export a type in a separate statement, since `export default type` is not valid:
```ts
// data shape
type AskRequest = {
  question: string;
  filePath: string;
};

export default AskRequest;

// contract
export default interface ThreadStoreInterface {
  load(key: string): Thread | undefined;
}
```
- Name records that cross a boundary (HTTP, SSE, `localStorage`) `…Dto` when they have no domain twin.
- Name a class that implements one contract after its interface, without the `Interface` suffix (`ThreadStoreInterface` → `ThreadStore`). Add a qualifier only when several implementations are real variants used side by side (`ClaudeApiAnswerer` / `AgentSdkAnswerer`). Test doubles follow the same rule, with no `Fake`, `Fixed` or `Recording` prefix, because the `test/` folder already marks them. If a test needs both the real class and the double, alias one import.
- A method containing `try/catch/finally` should contain nothing else: `try` is its first statement and nothing follows the last block. Keep the `try` block to the call that can throw, and keep `catch` to logging, mapping or rethrowing the error. Use `return await` inside `try`, so a rejected promise is caught. Guards, loops and follow-up work belong in the calling method. This applies to source code, not to test files:
```ts
// avoid
public async ask(request: AskRequest): Promise<boolean> {
  const messages = this._builder.build(request);
  try {
    return await this._client.stream(messages);
  } catch (error) {
    this._logger.error(`${error}`, Answerer.name);
    return false;
  }
}

// prefer
public async ask(request: AskRequest): Promise<boolean> {
  const messages = this._builder.build(request);
  return this.tryStream(messages);
}

private async tryStream(messages: Message[]): Promise<boolean> {
  try {
    return await this._client.stream(messages);
  } catch (error) {
    this._logger.error(`${error}`, Answerer.name);
    return false;
  }
}
```
- Don't pass method or constructor calls directly as arguments to other calls. Assign each result to a well-named local variable first, then pass the variable:
```ts
// avoid
panel.render(formatter.format(thread.lastAnswer()));

// prefer
const answer = thread.lastAnswer();
const html = formatter.format(answer);
panel.render(html);
```

## Tests

- Run tests in the CI image (see "Running Node and npm"). In a worktree, add `--prefix .worktrees/<name>`:
```
npm run in-container -- node --import tsx --test <PATH_TO_TEST_FILE>
```
- If a change affects existing code, run all unit tests from the root: `npm run in-container -- npm run test:units`
- Each test case should verify exactly one behavior.
- Avoid optional chaining (`?.`) on the value under test in assertions, because a missing value would then pass as `undefined`. Guard it with an `if` statement first:
```ts
if (thread.answer === undefined) {
  assert.fail("answer should not be undefined");
}

assert.strictEqual(thread.answer.text, "…");
```
- Put test helpers that build fixtures in a dedicated class in its own file, following the `Create<Thing>` pattern with a `run()` method (for example `test/diff/CreateDiff.ts`). Don't define them as local functions inside a test file.
- Restore every global a test changes in `afterEach`: `globalThis.fetch` and other `globalThis.*` members, `process.env` entries and `mock.timers`. Also stop any servers, sockets and timers a test starts. All unit tests run in one shared process, so a leak breaks or stalls tests in other files.
- Don't call the real Claude API in unit tests. Use a test double for the answerer interface.
- Newly added files should have tests. Pure type files (`type …` only) and entry points (`main.ts`) are exempt.
- Check whether existing tests already cover the new behavior.

### Browser tests

- A change to what the userscript does on the page comes with a new or updated spec in `infrastructure/e2e/specs/`. So does a backend change the browser can see. A spec that stores a thread or asks a question ends with the privacy checks: no `forgejo-ask` key left after resolving, no write to Forgejo, no comment or review on the PR.
- Import `test` and `expect` from `specs/e2eTest.ts`, and keep the selectors in the page objects. Wait with Playwright's `expect`, never with a fixed sleep or `networkidle`.
- The Chrome extension's specs are in `specs/extension/` and import `test` from `extensionTest.ts` there. They run in their own project, `chrome-extension`, and cover only what the extension adds: sites, storage, toolbar menu and relay. Playwright can't load extensions into Firefox, so check a change to `app/client/extension/` there by hand, with an answer that takes over 30 seconds.
- The suite runs in its own image, not in `in-container`'s. Build it once, and again after its tag was raised: `npm run build:e2e-image`. In a worktree, add `--prefix .worktrees/<name>`:
```
npm run in-e2e-container -- npm run test:e2e
npm run in-e2e-container -- npm run test:e2e -- --project=firefox settings
```
  The first runs everything in Chromium and Firefox (6 to 9 minutes), the second only the specs whose path contains `settings`, in Firefox. Don't start two runs in the same checkout at once: they share `playwright-report/`, `test-results/` and the backend's build.
- In CI the suite runs nightly on `main` and by hand, not on every PR. Before a branch that changes the userscript, the backend or the suite is merged, run the workflow "Run browser tests" on it (`workflow_dispatch`).

## Shell commands

Commands run under a read block that asks for permission whenever the shell parser can't analyse a command. Keep every command parser-simple:
- Run commands from the repository root, with no `cd` prefix. For a worktree, use `git -C` and `npm --prefix` (see Git).
- Use one plain command per call, or a short `&&` of plain ones. Avoid:
  - `;` chains
  - `for`/`while` loops
  - shell variables (`f=…; $f`)
  - command or process substitution (`$(…)`, `<(…)`)
  - `bash -c`
  - `| xargs`
  - inline scripts (`node -e`, heredoc scripts)
- Use literal repo-relative paths. No glob pathspecs for git (`-- '*/src/*'`); pass directories instead.
- Read files with the Read tool, not `cat` (and not `cat` on several files). Edit files with the Edit/Write tools, not `sed -i`.
- Don't read or write files outside the repository through the shell (for example by redirecting to or grepping `/tmp/...`). Use the Read/Write tools for those.

## Linting

- Modified or added files should not contain any linter errors.
- Run linting from the repository root, in the CI image (see "Running Node and npm").
- Lint the whole project with `npm run in-container -- npm run lint`.
- Lint a specific file with `npm run in-container -- npm run lint:file -- <PATH_TO_FILE>`.
- Type-check with `npm run in-container -- npm run typecheck`.

## Secrets

- `infrastructure/scripts/npm-package/publish.sh` publishes the backend's package. CI runs it after a release; run it yourself only when the user asks for it in the current request.
- `npm run sign:firefox-extension` uploads the extension and its source code to Mozilla. Run it only when the user asks for it in the current request.
- `npm run submit:firefox-extension` does the same for the listed add-on, which makes the version public once Mozilla has reviewed it. Run it only when the user asks for it in the current request, and only in a clone of the published repository at the release's tag. Never sign a release version as unlisted first: Mozilla takes a version number once.
- The Anthropic API key, the shared secret between the userscript and the backend, any Forgejo token and the addons.mozilla.org keys (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`) live in `.env` (git-ignored), the desktop keyring or the userscript manager's storage. Never commit them, never log them, and never put them in the userscript source.

## Git

- Do each piece of work (a feature, a fix, a plan or instruction change) on its own branch in its own git worktree under `.worktrees/<name>`, created from `main`: `git worktree add -b <branch> .worktrees/<name> main`. Never switch branches, stash or reset in the main working tree: it may hold someone else's uncommitted work, and a stash or branch switch can mix that work into yours.
  - Keep commands parser-simple from the repository root: `git -C .worktrees/<name> …` and `npm --prefix .worktrees/<name> run …`. Use the Read/Edit/Write tools with the worktree's absolute paths.
  - Install a new worktree's dependencies before running anything in it: `npm --prefix .worktrees/<name> run in-container -- npm ci`. Without its own `node_modules`, Node and TypeScript would fall back to the repository root's, whose `@forgejo-ask/shared` link points at the main working tree's `app/shared/`, so tests and builds would silently use another checkout's code.
  - `.worktrees/` is git-ignored and ESLint ignores it, so the main working tree's lint and status don't see the worktrees.
  - Remove a worktree with `git worktree remove .worktrees/<name>` once its branch is merged or dropped.
- Only commit, push or open a pull request when the user asks for it in the current request. Permission given for one step or task does not carry over to the next. Otherwise, finish and verify the work, leave it uncommitted, and ask.
- After every push to a branch with an open pull request (follow-up commits, review fixes, a merge or rebase of `main`), check that the PR's title and description still match the whole branch (`git diff origin/main...HEAD --stat` and the commit list), not just the last commit. Update what no longer matches: dependencies on PRs that have since merged, resolved conflicts, verification results that were re-run, files added, renamed or removed. Describe the branch as it is now, without a changelog of pushes, and keep the attribution line. Updating the description is part of the push and needs no separate approval.
- Use conventional commit messages.
- If a new file is added, the commit message should follow the pattern `<type>[optional scope]: add <fileName>.<fileExtension>`.
- Keep commits cherry-pickable: each commit is self-contained and can be applied to `main` on its own. It builds, its tests pass, it contains the tests and docs for its own change, and it doesn't depend on a later commit. Keep unrelated changes (code, plan updates, instruction files) in separate commits.
- If the work follows a plan file, mark each phase or step in it once it's finished (` — ✅ DONE (YYYY-MM-DD)`) and note any deviations and how it was verified.
