# Contributing

Bug reports, ideas and patches are welcome. For a vulnerability, follow `SECURITY.md` instead of opening an issue.

## How this repository works

This repository is a published copy. Development happens in a private one, and each publication arrives here as a single commit whose message starts with `[SYNC]`. So:

- **Issues** are read and answered here.
- **Pull requests** are reviewed here but not merged here. A maintainer ports an accepted change to the private repository, and it comes back with the next publication. Your pull request is then closed with a note. If you agree, the port's commit credits you with a `Co-Authored-By` line, with the public name and address you choose.
- **`main`** is written by publications only.

For anything larger than a small fix, open an issue first, so you don't write something that won't be taken.

Contributions are licensed like the project: GPL-3.0-or-later with the additional permission in `LICENSE-EXCEPTION.md`.

## Reporting a bug

Please name:

- the Forgejo version (usually at the bottom of its pages) and the kind of page: a PR, a commit or a file
- the browser, and whether you use the extension or the userscript, with the userscript manager and its version
- the backend's version (`forgejo-ask status`, or the first lines of its log) and the thread's mode
- what you expected and what happened, with the error in the panel and the backend's log

Look through the log and any screenshot before you post them: they can name your repositories, files and hosts. Never post the shared secret, an API key or a token.

## Development setup

You need `git`, podman and npm. Run every `node`, `npm` and `npx` command in the image CI uses; the host's npm only starts the container:

```
npm run in-container -- npm ci
npm run in-container -- npm run test:units
npm run in-container -- npm run lint
npm run in-container -- npm run typecheck
```

- The backend, the userscript, the browser extensions and the code they share are npm workspaces with a `package.json` each; the root scripts above work across them. After pulling a change to any `package.json`, run `npm ci` again.
- **`AGENTS.md`** has the layout, the architecture, the code style and the rules for tests. They apply to people and to coding agents alike.
- New code comes with tests, and a change to what users see comes with its part of the Readme.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/).
- **Versions:** don't edit a `version` field. A patch release is made automatically for everything a change touches. If yours needs a minor or major bump, run `npm run in-container -- npx changeset` and commit the file it writes. `infrastructure/scripts/versioning/Readme.md` has the details.

### Privacy

Nothing may be posted to Forgejo without the user's own click, and resolving a thread has to delete it everywhere. A change that keeps data in a new place must also delete it there.

### Browser tests

The browser tests run the built userscript and backend against a real Forgejo, in headless Chromium and Firefox, and the built Chrome extension in Chromium. Only the model is fake, so they need no API key and cost nothing. Everything runs in one podman container that is removed afterwards. They read neither your `.env` nor your keyring.

1. `npm run build:e2e-image` builds the image once (about 3 GB, with the browsers and Forgejo).
2. `npm run in-e2e-container -- npm run test:e2e` runs everything, in about 6 to 9 minutes. Add `-- --project=firefox` for one browser, `-- --project=chrome-extension` for the extension, and part of a spec's file name for one spec: `npm run in-e2e-container -- npm run test:e2e -- --project=firefox settings`.

After a failure, the report is in `playwright-report/index.html`, and the traces and screenshots are in `test-results/`. The maintainers' CI runs them every night. Userscript managers are replaced by a small stand-in for their GM functions, so a real Violentmonkey or Tampermonkey install isn't covered. Neither is the Firefox extension, since Playwright can't load extensions into Firefox.

### Showcase page

`docs/index.html` is a static page that shows what the tool does. Its screenshots come from the browser tests' harness, with the made-up pull request in `infrastructure/e2e/fixtures/parcel-shop/` and the answers in `infrastructure/e2e/showcase/`. After a change to the UI, take them again:

```
npm run in-e2e-container -- npm run showcase:screenshots
```

## Release checklist

For maintainers. It covers only what the browser tests can't: real userscript managers, the closed shadow root and https. Run the browser tests first. Do it before a release that changes one of these:

| Changed | Run |
|---|---|
| Transport (`app/client/userscript/src/backend/`, `GmPlatform`), `@grant` or `@connect` | parts A and B, both pairs |
| Storage, settings, trusted sites | parts A and C, both pairs |
| Selectors or the kinds of page | parts A and D, one pair |
| Userscript header (`@match`, version) | parts A and C, both pairs |
| The browser extension | part E |

**Pairs:** Violentmonkey in Firefox, and Tampermonkey in Chrome or Chromium.

**Setup:**
- a fresh browser profile with only the manager in it, and "Allow User Scripts" on in Chromium
- a test Forgejo behind a local TLS proxy such as Caddy, so that the page is on https, and reachable over http too
- the backend in `diff` mode against a stand-in for the Messages API (`ANTHROPIC_BASE_URL`) whose answer takes at least 10 seconds, with a throwaway secret and both origins, https and http, in `FORGEJO_ASK_ALLOWED_ORIGIN`
- a userscript built with `FORGEJO_ASK_MATCH` for both origins and `FORGEJO_ASK_OUTFILE` outside the checkout

**A. Every time:**
1. Install the build. The manager's dialog shows the expected matches and grants.
2. Open the PR. The Ask buttons are grey, the badge says "Not trusted", and the backend's log shows no request.
3. Open the settings from the manager's menu and save the backend's address and the secret. When opened again, the popup shows the address but not the secret.
4. Click a line's button, then Trust. The buttons work without a reload.
5. Ask about the line. The answer appears piece by piece, not all at once at the end.
6. Reload. The thread is still there. Resolve it.
7. No `forgejo-ask:…` key is left in `localStorage`, and the PR has no new comment or review.

**B. Transport:**
1. Ask, and click Resolve while the answer arrives. The backend's log shows the request as aborted, and the next question works.
2. Ask, and close the panel while the answer arrives. After a reload the whole answer is there.
3. Stop the backend and ask. The panel shows an error. Start it again; the next question works.
4. Open the http address, trust it and repeat A5 there. The page's Network panel shows no request to the backend: on an http page too, they go through `GM_xmlhttpRequest`.

**C. Storage and updates.** The userscript's builds name no update address; add `@updateURL` and `@downloadURL` by hand for this part.
1. Serve the build without sites from a local address, with both update addresses pointing at it, and install it. Add the site as a user match and trust it. Ask a question and leave the thread open.
2. Raise the version, serve it, and let the manager check for updates. After a reload, the new version runs, and the user match, the trust, the address and the secret are still there.
3. The thread from before the update shows its answer, takes a follow-up and can be resolved.
4. Remove the site from the trusted sites in the popup while it has a thread. After the next visit its `forgejo-ask:…` keys are gone.

**D. Pages:** one line question and Resolve on each, on the oldest and the newest supported Forgejo:
1. a PR in unified and in split view, there also on the old side
2. a commit, and a commit opened from a PR's "Commits" tab
3. a file page, for a line and for the whole file
4. a large PR: the lines behind "Load diff" and "Show more" get buttons

**E. Extension,** in Firefox and Chrome:
1. Add a site. The browser asks for the permission, and the menu below the toolbar button works.
2. An answer streams on an https page.
3. In Firefox, an answer that starts only after more than 30 seconds arrives.
