# Forgejo Ask

Privately ask an agent about a line, a file or the whole PR on a Forgejo PR's "Files changed" page, and about a commit or a file view in the same way. The agent reads a checkout of the PR, so it can answer questions such as "who else calls this?". Only you see the answers. Nothing is posted to Forgejo. **Resolve** deletes the thread from your browser and its session, transcript and checkout from the backend, and the repository's clone once no open thread reads it.

![A private thread below a line of a diff on Forgejo, with a question and the agent's answer](docs/images/ask-a-line.png)

*An example with a made-up pull request and a hand-written answer. The page `docs/index.html` shows more.*

> **Your code leaves your machine.** Each question sends the diff, the title and description, and every file the agent reads to the model provider you configured: Anthropic's Claude API, unless you choose another. Check with your organisation before you use it on code that isn't yours. See "Use" and "Models" for what is sent where, and "Verify it yourself" for how to check it.

Forgejo Ask is self-hosted. A small backend runs on your own computer with your own API key, and a browser extension (or a userscript) adds the buttons to your Forgejo's pages. Nothing has to be installed on the Forgejo server.

Unofficial. Not affiliated with or endorsed by the Forgejo project, Codeberg e.V. or Anthropic.

## Requirements

- **Linux**, with systemd to install the backend as a service. [Trying it out](#try-it-without-installing) works without. Other systems aren't supported or checked.
- **Rootless podman** 4.9.3 or newer with pasta (package `passt`).
- **A model key:** a Claude API key from the [Claude Console](https://platform.claude.com/), billed per use. A Claude subscription doesn't work here. Other providers and local models answer from the diff only (see "Models").
- **Firefox** 142 or newer, or **Chrome, Chromium or Edge** 116 or newer.
- **Forgejo 15 or 17** (see "Supported Forgejo versions").

## Quickstart

1. **Install the backend.** Download the installer, read it, then run it as yourself, not with `sudo`:
   ```
   curl --fail --location --remote-name https://raw.githubusercontent.com/mandano/forgejo-ask/main/install.sh
   less install.sh
   sh install.sh
   ```
   It asks for your Forgejo's address, a read-only Forgejo token (for private repositories) and the API key. At the end it prints the backend's address and a shared secret. "Install the backend as a service" says what it sets up and how to remove it.
   To look at it first without installing anything, run `sh install.sh --try` instead (see "Try it without installing").
2. **Install the browser extension.** It isn't in the browser stores yet, so you build it from a checkout for now; "Browser extension" has the steps. Firefox drops an unsigned extension at every restart, and that section also says how to keep it.
3. **Connect the two.** Click the extension's toolbar button → **Manage sites** and add your Forgejo. Then open a PR's "Files changed" there, choose toolbar button → **Settings**, enter the address and the secret from step 1, and reload the page.
4. **Ask.** Hover a line of the diff and click **Ask**.

There are other ways to run each half: the [userscript](#userscript) instead of the extension, and the backend [from a checkout](#run-the-backend-from-a-checkout) instead of the service.

## Try it without installing

```
sh install.sh --try
```

This runs the backend in your terminal until you press Ctrl-C. It asks the same questions as the installer, builds the image, and prints an address and a shared secret that are good for this one trial. Enter them in the extension's or the userscript's settings, as in "Quickstart". It needs the same podman as the service, but no systemd.

- **Nothing stays.** Ctrl-C, or closing the terminal, removes the containers, the volumes with the clones and sessions, and the image. Only the Node base image stays (`podman rmi docker.io/library/node:26-slim`). There are no units, no settings files and no `forgejo-ask` command.
- **Your keys aren't stored.** The containers read them from standard input, so podman never writes them to its files, as it does with the service's secrets.
- **The containers are as restricted as the service's:** the backend has no network of its own, and the gateway passes it on only to Anthropic's API and your Forgejo. The terminal shows the backend's log, with a `denied` line for every connection to another host.
- **Your code still goes to Anthropic, and questions cost money,** as with the service.
- **Resolve your threads before you end it.** They are in the browser, where the trial can't delete them.
- It uses port 8787. If that is taken, for example by an installed backend, choose another: `FORGEJO_ASK_PORT=8788 sh install.sh --try`. An installed backend isn't touched.
- Claude is the only provider here, with the default model and settings. Other models need the service or a checkout.

If the trial was killed or the computer went down, its containers or volumes may be left. The next trial removes what isn't running any more and tells you how to stop what is. The image is built anew each time, which downloads a few hundred megabytes and can take some minutes.

To keep the backend, run `sh install.sh`.

## Install the backend as a service

`install.sh` sets up the backend for your user without a checkout, Node or an `.env` file. It builds the image from the npm package `forgejo-ask` and runs the two containers described in "Run the backend in a container", as systemd user services that start at login. "Requirements" lists what it needs.

"Quickstart" has the commands. `install.sh` downloads the package from the latest [release](https://github.com/mandano/forgejo-ask/releases) on GitHub and uses it only if the project's release workflow built it (see "Where the backend's package comes from"). Building the image downloads the Claude Agent SDK and Claude Code from Anthropic's npm packages, under Anthropic's Commercial Terms of Service.

The command `forgejo-ask` looks after it from then on:

| Command | What it does |
|---|---|
| `forgejo-ask status` | The version, the address, the sites and whether both services run. |
| `forgejo-ask logs` | The backend's log. Options go to `journalctl`, such as `-f` or `--since today`. |
| `forgejo-ask apply` | Checks the settings and restarts the backend with them. A setting it refuses changes nothing. |
| `forgejo-ask add-site <origin>` | Lets another Forgejo use the backend, and asks for its token. Add the site in the browser too. |
| `forgejo-ask update [version]` | Installs the newest version, or the one named. If it doesn't start, the previous version runs again. Nothing checks for updates by itself. |
| `forgejo-ask uninstall` | Removes the services, settings, keys, clones, sessions, images and the command. Remove your sites in the extension first, since the threads are in the browser. |

- **Settings** are in `~/.config/forgejo-ask/settings.env`, one `NAME=value` per line without quotes. `.env.example` describes them. Run `forgejo-ask apply` after an edit. Where this Readme says to set something in `.env` and restart the backend, do that instead. The backend's container is called `forgejo-ask-service-backend` here.
- **Keys and tokens** are podman secrets named `forgejo-ask-<VARIABLE>`. Podman keeps them **unencrypted** in your home folder, so they are protected no better than in `.env`, and `podman inspect` shows them to your own user. `forgejo-ask help` says how to change one. The keyring isn't used here.
- **Start at boot** instead of at login: `loginctl enable-linger`.
- **From an npm registry** instead of GitHub: run `install.sh` with `FORGEJO_ASK_NPM_REGISTRY` set to its address, such as `https://forgejo.example.org/api/packages/<owner>/npm`. Updates then come from there too, until you delete `~/.config/forgejo-ask/registry`. A package from a registry is taken as it is: nothing checks where it was built. If the registry wants a sign-in to read, export `FORGEJO_ASK_NPM_TOKEN` first; the token isn't stored, so `forgejo-ask update` needs it again.
- It uses port 8787 like `npm run start:container`, so only one of the two can run unless you change `FORGEJO_ASK_PORT` of one.

## Browser extension

The extension for Firefox and Chrome does the same as the userscript, without a userscript manager. The backend needs no other settings than for the userscript, and still has to list your Forgejo in `FORGEJO_ASK_ALLOWED_ORIGIN`.

**Use either the userscript or the extension on a site, not both**, or every button shows up twice.

### Build it

It isn't in the Chrome Web Store or on addons.mozilla.org yet. Until then, build it from a clone of this repository. That needs `git`, podman and npm; npm only starts a container with the right Node version, so yours doesn't matter.

```
git clone https://github.com/mandano/forgejo-ask.git
cd forgejo-ask
npm run in-container -- npm ci
npm run in-container -- npm run build:extensions
```

### Install it

- **Chrome, Chromium, Edge** (116 or newer): open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose `app/client/extension/chrome/dist/`. It stays installed across restarts. After a new build, click its reload button there.
- **Firefox** (142 or newer), one of:
  - **For a try:** open `about:debugging`, choose **This Firefox** → **Load Temporary Add-on** and pick `app/client/extension/firefox/dist/manifest.json`. It is gone after a restart.
  - **To keep it:** install a signed `.xpi` from a file, on `about:addons` → gear menu → **Install Add-on From File**. `npm run sign:firefox-extension` makes one in `app/client/extension/firefox/artifacts/`. That needs API keys from [addons.mozilla.org](https://addons.mozilla.org/developers/addon/api/key/) in `.env` or the keyring (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`), and it sends the extension and its source code to Mozilla, but no settings and no secret.
  - **Unsigned:** Firefox Developer Edition and Nightly install the zip that `npm run package:firefox-extension` writes to the same folder, once `xpinstall.signatures.required` is `false` in `about:config`.

### Set up the extension

1. **Add your Forgejo.** Click the toolbar button → **Manage sites**, enter the address (such as `https://git.example.org`) and accept the browser's prompt. The extension runs on no other site. Adding a site also trusts it. Reload its pages that are already open.
2. **Enter the settings.** Open a PR's "Files changed", a commit or a file on that site, then toolbar button → **Settings**, and enter the backend URL and the secret. Reload the page.

Everything under "Use" then works as with the userscript. The toolbar menu also has **Open threads**.

If Firefox shows an error instead of an answer, check that the extension may still reach the backend: `about:addons` → Forgejo Ask → **Permissions** must allow `127.0.0.1` and `localhost`. Adding a site asks for them again.

**To remove a site,** choose **Manage sites** → **Remove**. The extension stops working there at once. Only a page of the site can delete its threads, so the site is listed under "Being removed" until you next open a PR's changed files, a commit or a file there. That visit deletes the threads, and the browser's permission is given back. Do this for every site before you uninstall the extension: uninstalling deletes its settings, but not the threads in the sites' `localStorage`.

Your requests go through the extension's background, not the page, so an https Forgejo works with the backend on http. The background reaches only `127.0.0.1` and `localhost`, and there only the `/v1/…` paths of the backend address in the settings.

## Userscript

The userscript does the same as the extension, in a userscript manager. **Use one or the other on a site, not both.** There is no ready-made file to download, and it doesn't update itself: for a new version, build and install it again.

1. Build it in a clone of this repository (see "Build it" above for the clone and the first command): `npm run in-container -- npm run build:userscript`. Its `@version` comes from the userscript's version and the commits since its release, so the userscript manager offers every newer build as an update.
2. Install `app/client/userscript/dist/forgejo-ask.user.js` in Violentmonkey or Tampermonkey, then name your Forgejo's pages (see "Choose the sites it runs on"). Until then it runs nowhere.
   In Chrome and Chromium, also turn on **Allow User Scripts** for the userscript manager: open `chrome://extensions` and click **Details** on its entry. It is off for a newly installed manager, and no userscript runs until it is on. Firefox needs nothing.
3. On one of those pages, open the userscript menu, choose **Forgejo Ask: settings** (Tampermonkey shows it as **settings**, below the script's name), and enter the backend URL and the same secret.
4. Open a PR's "Files changed" on your Forgejo, click the red **Not trusted** badge at the bottom right and choose **Trust** (see "Trusted sites"). An installation from before this check asks once too; its threads are kept.

### Choose the sites it runs on

The userscript runs on no site by default: its `@match` lines name `forgejo.invalid`, a host that can't exist. Only the userscript manager decides where a script runs, so you add your Forgejo there, not in the script's own settings popup. These are the four patterns, for a PR's "Files changed", a commit opened in a PR's "Commits" tab, a commit's own page and a file view. Replace `https://git.example.org` with your Forgejo's address, including `http://` and the port if it has one, and keep the rest:

```
https://git.example.org/*/*/pulls/*/files*
https://git.example.org/*/*/pulls/*/commits/*
https://git.example.org/*/*/commit/*
https://git.example.org/*/*/src/*
```

- **Violentmonkey:** open the dashboard, edit the script and switch to its settings tab. Paste the lines into the `@match` box, one per line, and save.
- **Tampermonkey:** open the dashboard, click the script and switch to its settings tab. Under **User matches**, click **Add…** once for each line, since it takes one pattern at a time.

Or build them in, as a comma-separated list that replaces the default:

```
FORGEJO_ASK_MATCH='https://git.example.org/*/*/pulls/*/files*,https://git.example.org/*/*/pulls/*/commits/*,https://git.example.org/*/*/commit/*,https://git.example.org/*/*/src/*' npm run build:userscript
```

### Trusted sites

The userscript sends nothing to the backend from a site you haven't trusted, and shows no threads there. The Ask buttons are grey and the badge at the bottom right reads **Not trusted**; a click on either asks whether you trust this site. After **Trust** the page works at once, without a reload, and the panel of the button you clicked opens. A site is an origin, so `http://` and `https://` or another port count separately. The list is in the userscript manager's storage, where a page can't change it.

**Off on this site** hides the userscript there completely. The menu entry **Forgejo Ask: settings** still works on such a site. Its section "Sites" lists the trusted and the switched-off sites, removes a site's trust and switches a site back on.

Removing a site's trust or switching it off deletes its threads from the browser, on your next visit there if you are on another site. Nothing is sent from that site any more, so the agent sessions of those threads aren't deleted right away: their ids (no text) wait in the site's `localStorage` until you trust it again, and the backend deletes sessions after `FORGEJO_ASK_SESSION_DAYS` anyway.

### Checked browsers and userscript managers

The userscript was checked in these real installs, in December 2026:

| Userscript manager | Browser | Forgejo |
|---|---|---|
| Violentmonkey 2.50.0 | Firefox 162 | 15.0.11, 17.0.5 |
| Tampermonkey 5.5.1 | Chromium 161 | 15.0.11, 17.0.5 |
| Tampermonkey 5.5.1 | Firefox 162 | 15.0.11 |

Violentmonkey in Firefox was also checked on Codeberg, which ran a development build of Forgejo 17. Answers arrive piece by piece in all of them, on http and https pages (Forgejo 17 was checked on https only). Google Chrome itself, Violentmonkey in Chrome and other managers may work, but nobody has checked them.

## Several Forgejo instances

One backend can serve several Forgejo instances. With the service, `forgejo-ask add-site <origin>` adds one and its token. From a checkout, list their origins in `.env`, separated by commas:

```
FORGEJO_ASK_ALLOWED_ORIGIN=https://forgejo.example.org,https://codeberg.org
FORGEJO_ASK_FORGEJO_TOKEN=https://forgejo.example.org=<token>,https://codeberg.org=<token>
```

- **Both sides must allow a site:** you trust it in the browser, and the backend lists it. The backend answers `400` to a question from a site it doesn't list.
- **Tokens** are `origin=token` pairs, and git sends each one to its own instance only. An instance without a pair is read anonymously. A token without its origin works with a single instance only; with several, the backend refuses to start.
- **`FORGEJO_ASK_FORGEJO_URL`** takes `origin=url` pairs, for the instances the backend reaches under another URL than your browser.
- **Repositories with the same name** on two instances stay separate: each has its own clone, checkouts, sessions and "Clear cached code".
- **Changing from one instance to several:** keep the existing origin first, since open threads' sessions from before this version belong to the first origin. Kept clones from before it are deleted at the next start and fetched again when needed.
- The userscript must also match the other site (`FORGEJO_ASK_MATCH`, or a match you add in the userscript manager). An older userscript, which doesn't say which site it runs on, gets `400` once several origins are listed.

## Supported Forgejo versions

Forgejo Ask supports **Forgejo 15 (LTS) and 17**, the two versions Forgejo itself still maintained on 1 January 2027 ([its release schedule](https://forgejo.org/docs/latest/admin/release-schedule/)). The browser tests pass on 15.0.15, 16.0.7 and 17.0.5, in Chromium and Firefox.

Forgejo 16 works too, but Forgejo ended its support in October 2026, so problems that show up only there won't be fixed. Versions before 15 and Gitea are unchecked. On a newer version the Ask buttons may be missing or in the wrong place until Forgejo Ask has been checked against it.

## Use

Hover a diff line and click **Ask**, just left of Forgejo's "+", or on a file view just left of the code. To have it at the right end of the line instead, tick "Put the Ask button at the right end of the line" under "Buttons on the page" in the settings popup and reload. Two more buttons are off by default, so Forgejo's bars stay as they are; tick them in the same place and reload: **Ask about file** in each file header, and **Ask about PR** in the bar above the files for a question about the whole pull request ("summarize the risk in this PR"). An open thread about a file or the whole PR stays in the badge's list when its button is off. A single commit's page (`/{owner}/{repo}/commit/{sha}`, or `/{owner}/{repo}/pulls/{n}/commits/{sha}` from a PR's "Commits" tab; both show the same threads) has the same buttons and settings, with **Ask about commit** for the whole commit, once the backend says it answers commit questions; it has no **Promote to comment**, since a commit has no review comments. A file view (`/{owner}/{repo}/src/{branch|tag|commit}/{ref}/{path}`) has an **Ask** button on every line and always **Ask about this file** in the file header, also once the backend says it answers file questions. Rendered Markdown gets only the file button (**View source** shows the lines), and images and binary files get none. A commit view opened with a short sha gets no buttons, since its page doesn't name the full commit; the "Browse source" and "View file" links use the full sha. A file view's threads belong to the branch or tag, not to its commit: after the branch moved, a line thread follows its line, and a thread whose line is gone moves to the badge's orphan list until the line is back. Ctrl+Enter sends the question. Lines with a thread keep their button highlighted, and the badge at the bottom right lists the open threads.

The diff, the PR title and description (or on a commit page the commit message, on a file view the file) and every file the agent reads are sent to the provider of the thread's model: the Claude API unless the backend lists other models (see "Models"). On a file view, the `diff` mode is called "only this file" and sends the file as the page's commit has it. A file over 400 kB, or one that isn't text, can't be sent that way; `checkout` reads it from the repository instead.

## Modes

Each thread has a mode, which says what the agent may see. `FORGEJO_ASK_MODES` lists the modes the backend allows (default `diff,checkout`). `FORGEJO_ASK_MODE` sets the mode of a new thread (default `checkout`). A thread keeps the mode of its first answer for every follow-up. The old names `agent` and `api` are still accepted, for `checkout` and `diff`.

- `checkout` (default): the backend fetches `refs/pull/N/head` into a bare clone below `FORGEJO_ASK_DATA_DIR` and checks it out as a `git worktree`. The Claude Agent SDK then answers in that worktree. It has only Read, Grep and Glob, a hook denies every path outside the worktree (links included), and nothing is loaded from the checkout (settings, hooks, `CLAUDE.md`, MCP servers). Follow-ups resume the same agent session. Each session runs Claude Code with its own config folder below the data folder (`CLAUDE_CONFIG_DIR`), so its transcript and everything else Claude Code writes stay out of `~/.claude` and are deleted on resolve. Claude Code authenticates with the model's API key only. It gets none of the variables that would lead it to your Claude login (`CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_SECURESTORAGE_CONFIG_DIR`, `ANTHROPIC_PROFILE`, `ANTHROPIC_CONFIG_DIR`), and it never reads `~/.claude`. The backend also turns off what Claude Code sends besides the answer (`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`): usage metrics, and extra model requests that repeat the question to name the session.
- `diff`: the Messages API sees only the diff, the PR title and the description.

The `session` event names the mode the backend runs the session in.

The `working-copy` mode, in which the agent read your own local clone, was removed: the agent now never reads a folder that holds files git doesn't track. A backend whose `FORGEJO_ASK_MODES` or `FORGEJO_ASK_MODE` still names it doesn't start and says so. A thread that was started in it gets `400` for a follow-up; resolve it, which deletes its session record and transcript as before.

### Local clones

If you already have the repository on disk, set `FORGEJO_ASK_LOCAL_ROOTS` to the folders that hold your projects (absolute, separated by `:`). The backend looks one and two levels below each root for git working copies. It skips hidden folders, `node_modules` and links that lead out of the root, and it keeps the results in memory for a minute. A clone counts if one of its remotes has the same host and `owner/name` as the Forgejo repository. Scheme and port are ignored, so HTTP and SSH remotes both count.

`GET /v1/repos/{owner}/{name}/capabilities` returns the allowed modes, the default mode and the matching clones, each as `{ id, label }`. The id is an HMAC of the clone's path keyed with the shared secret. The label is the path relative to its root. Neither the browser nor the log ever gets an absolute path.

A `checkout` request with `localRepoId` borrows that clone's git objects for a new session's fetch. Git only reads from your clone. The fetch then downloads only the objects the clone lacks, and `git repack -a -d` copies the borrowed objects into the cache, so the cache doesn't depend on your clone afterwards. If the id no longer resolves or borrowing fails, the PR head is fetched from Forgejo as usual. The agent still reads only the worktree of the PR head, never your working copy.

### Keeping a repository's clone

By default, resolving the last thread on a repository deletes its bare clone, so the next question fetches the PR head again. To fetch less from Forgejo, tick "Keep the fetched code after resolving" for the repository in the settings popup. A new thread's first question then sends `keepRepoCache: true`. The backend records that choice in `repos/{hash}.json` next to the clone, together with the time it was last used. The latest new thread on the repository decides. Worktrees and sessions are still deleted on resolve; only the bare clone stays.

A kept clone is deleted `FORGEJO_ASK_REPO_CACHE_DAYS` days (default 14) after its last use, meaning the last new thread or the resolve of the last thread on it. The backend checks this on startup and then every hour. "Clear cached code" in the popup (`DELETE /v1/repos/{owner}/{name}/cache`) and `DELETE /v1/cache` delete clones right away. A clone that an open thread still reads is not deleted, so that thread keeps working. Instead it stops being kept, and it goes with the last thread's resolve; the reply counts it in `inUse`. Unticking the box or "Forget settings for this repository" also clears that repository's clone. Records left by a failed fetch are cleaned up by the same hourly check.

### Sessions nobody resolves

Resolving a thread is how its agent session normally ends. Some sessions are never resolved: the browser's storage was cleared, the thread was asked from another browser, or the page was left just as the first answer completed. So the same hourly check also deletes every agent session whose last question is `FORGEJO_ASK_SESSION_DAYS` days old (default 30), exactly as a resolve would: its Claude Code folder with the transcript, its record, its worktree, and the clone unless it is kept. Each session record holds the time of its last question (`lastUsedAt`). Records from before this check get that time on the first check, so they go the set number of days after the upgrade. A follow-up in a thread whose session expired still works: the backend starts a new session under the same id and sends the thread's history along, so only the agent's own notes from earlier turns are gone.

## Models

The backend owner decides which models a thread may use. Without `FORGEJO_ASK_MODELS`, there is one: Claude, set by `FORGEJO_ASK_MODEL` (default `claude-opus-5-5`) and `FORGEJO_ASK_EFFORT` (default `high`). To offer more, set `FORGEJO_ASK_MODELS` to a JSON list on one line, and leave `FORGEJO_ASK_MODEL` and `FORGEJO_ASK_EFFORT` unset (the backend won't start with both):

```
FORGEJO_ASK_MODELS=[{"id":"opus","label":"Opus","provider":"anthropic","model":"claude-opus-5-5","effort":"high"},{"id":"local","label":"Qwen (local)","provider":"openai-compatible","baseUrl":"http://localhost:11434/v1","model":"qwen3-coder","keyEnv":null,"retention":"local, nothing leaves this machine"}]
FORGEJO_ASK_DEFAULT_MODEL=opus
```

| Field | Meaning |
|---|---|
| `id` (required) | What the browser sends, and what threads and sessions store. Letters, digits and `. _ : -`. |
| `provider` (required) | `anthropic` (the Claude API) or `openai-compatible` (Chat Completions: OpenAI, Mistral, OpenRouter, Gemini's OpenAI-compatible endpoint, Ollama, LM Studio, vLLM, …). |
| `model` (required) | The provider's model name. |
| `label` | Shown in the picker. Default: `model`. |
| `effort` | `anthropic`: `low`, `medium`, `high`, `xhigh` or `max` (default `high`). `openai-compatible`: `low`, `medium` or `high`, sent as `reasoning_effort` (default: none, since servers that don't reason reject it). |
| `baseUrl` | `http(s)`, without credentials, query or fragment. Default: the provider's own endpoint (for `anthropic`, `ANTHROPIC_BASE_URL` if set). |
| `keyEnv` | The variable that holds the key. Default `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. `null` for a local server that needs none. It can't name a `FORGEJO_ASK_` variable. |
| `retention` | Where the data goes, shown in the picker and the settings popup. Required unless the entry is `anthropic` on its own endpoint ("Anthropic API"). |

`FORGEJO_ASK_DEFAULT_MODEL` is the model of a request that names none (default: the first entry).

**Keys never go in the list.** Put each key in `.env` or the keyring, under the variable its entry names; the keyring lookup includes those variables. The backend refuses unknown fields such as `apiKey`, and its error messages name the entry and field, never a value. The startup log lists ids, providers and the base URLs' hosts only. Every entry's key must be set, or the backend won't start; only an `openai-compatible` entry with `keyEnv: null` (a local server) needs none. The backend reads the keys at startup: after you replace a key in `.env` or the keyring, restart it (or the container), or the provider keeps getting the old key and answers `401`.

When an `openai-compatible` provider refuses a call, the browser gets the backend's own message (for example "asks for payment" for `402`), and the backend log adds the provider's short reason. The reason is left out for `400` and `422`, which may quote the request, and for `401`, which may quote part of the key.

**Which model answers where.** `diff` answers with any model. `checkout` runs Claude Code, so only `anthropic` entries serve it. Claude Code gets the entry's key and base URL as `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL`, and none of the other key variables in the list, so it never sees another provider's key. Each mode in `FORGEJO_ASK_MODES` needs a model that can answer in it, and the default model must answer in the default mode, or the backend won't start.

**In the browser.** The settings popup has a global and a per-repository model, and the panel offers a picker before a thread's first question with only the models that fit its mode. Each model says where its data goes. A thread keeps its model for every follow-up: a follow-up in an agent session with another model gets `400`, because a Claude Code session can't be resumed by another model. A thread whose model was later removed from the list can't continue; resolve it. "Forget settings" removes the saved models, and resolving a thread deletes its model with it.

**Privacy.** Choosing a model chooses where the diff, the PR text and, in the agent modes, the files the agent reads are sent. The provider's own retention terms apply to what it receives, so check them for the repositories you use before you list a model. For OpenAI's own API the backend sends `store: false`; other OpenAI-compatible servers get no such field, since some reject fields they don't know.

## Run the backend from a checkout

For development, or if you want the keys in your desktop keyring. If you use the service, skip this section.

1. Install dependencies with the Node major version in `.nvmrc` (currently 26): `npm install`. `.npmrc` sets `engine-strict`, so an older Node refuses to install.
   Without that Node on the host, run any command in the official Node image through podman instead, for example `npm run in-container -- npm install` or `npm run in-container -- npm run test:units`. The host's npm only starts the container, so its version doesn't matter. The container mounts the repository at the same path and runs as your user, so it also works in a git worktree. CI uses the same image.
2. `cp .env.example .env`, then set `FORGEJO_ASK_SECRET` (`openssl rand -hex 32`) and `FORGEJO_ASK_ALLOWED_ORIGIN` (your Forgejo origin; see "Several Forgejo instances" for more than one).
   For private repositories, also set `FORGEJO_ASK_FORGEJO_TOKEN` to a read-only Forgejo token. `git` must be installed.
3. Set `ANTHROPIC_API_KEY` in `.env` (or the keyring, see below) to a Claude API key from the [Claude Console](https://platform.claude.com/). Every mode needs it, and the backend won't start without it. It never uses a Claude subscription login or an `ant auth login` profile, as Anthropic asks of tools built on the Agent SDK.

   To keep the secrets out of the plaintext `.env`, leave them empty there and store them in the desktop keyring instead. The backend tries these in order and takes the first it finds:
   1. **KDE Wallet**, with `kwallet-query`: in the KWallet app, create a folder `ForgejoAsk` in the wallet `kdewallet` (or the one named by `FORGEJO_ASK_KWALLET`), with a password entry per secret, named after the variable (`ANTHROPIC_API_KEY`, `FORGEJO_ASK_SECRET`, …). On the command line: `kwallet-query -f ForgejoAsk -w ANTHROPIC_API_KEY kdewallet` reads the value from standard input.
   2. **Secret Service** (GNOME Keyring, or KWallet's `ksecretd`), with `secret-tool` (`sudo apt install libsecret-tools`):
      ```
      secret-tool store --label="forgejo-ask ANTHROPIC_API_KEY" service forgejo-ask name ANTHROPIC_API_KEY
      ```
   A tool that isn't installed is skipped, and the log says so once. A tool that crashes (a signal, no permission to run it) is logged as an error with the variable's name and the reason, and the next store is tried. At the end the log names any secret found neither in `.env` nor in a keyring. Both `npm run start:backend` and `npm run start:container` look up `ANTHROPIC_API_KEY`, `FORGEJO_ASK_SECRET` and `FORGEJO_ASK_FORGEJO_TOKEN` when `.env` leaves them empty, and they log which names came from the keyring (never the values). A value in `.env` wins. Set `FORGEJO_ASK_KEYRING=off` to skip the lookup. The keyring protects the secrets at rest only: a running backend holds them in its environment, where other programs of your user can read them.
4. Start the backend: `npm run start:backend`. It listens on `127.0.0.1:8787` only. `FORGEJO_ASK_HOST` may also be `0.0.0.0`, but only inside a container that publishes the port on the host's `127.0.0.1`. On the host, or in a container with `--network=host`, keep `127.0.0.1`, or the backend is reachable from your LAN. Any other address stops the backend from starting.

## Run the backend in a container

Before the agent reads real PRs in `checkout` mode, run the backend in a rootless podman container. The container then sees only its data volume and your local roots, mounted read-only. Your home folder, `~/.ssh`, `~/.claude` and other repositories stay outside it. It also reaches only the hosts it needs: your models' endpoints and, in `checkout` mode, your Forgejo.

1. Set `ANTHROPIC_API_KEY` in `.env` or in the keyring (see "Run the backend from a checkout"). The launcher reads the keyring on the host, and the container doesn't look for one (`FORGEJO_ASK_KEYRING=off` in the image).
2. `npm run build:container` builds `localhost/forgejo-ask-backend` from `infrastructure/containerfiles/backend/`. The image holds no secret: the `.containerignore` there keeps `.env` out of the build. It is tagged `latest` and with the backend's version (`0.1.2`, or `0.1.2.3` three commits after that release; `-dirty` with uncommitted backend changes), which the backend also logs at startup and the label `org.opencontainers.image.version` holds. `npm run start:container` runs `latest`.
3. `npm run start:container` loads `.env`, checks the settings, and starts two containers from the image. `forgejo-ask-backend` is the backend, with:
   - a non-root user that owns your clones (`--userns=keep-id`), a read-only root file system, a `tmpfs` for `/tmp`, no capabilities and `no-new-privileges`;
   - the named volume `forgejo-ask-data` as the data folder (`/data`; `FORGEJO_ASK_DATA_DIR` is ignored);
   - each folder in `FORGEJO_ASK_LOCAL_ROOTS` mounted read-only at the same path, so clone ids and labels stay the same as without the container;
   - no network at all (`--network=none`). Requests come in and go out through two Unix sockets in the volume `forgejo-ask-sockets`, which it shares with the second container.

   `forgejo-ask-gateway` is the backend's only connection to anything. It has the same restrictions, but gets none of your settings, secrets or folders:
   - It publishes the port on the host's `127.0.0.1` only and passes the connections on to the backend (`FORGEJO_ASK_HOST` is ignored).
   - It is an http proxy that connects to the hosts and ports from your settings and refuses everything else: the models' endpoints and, unless `diff` is the only mode, each Forgejo's clone URL. It logs that list at startup (`the backend can reach: …`) and each refused connection (`denied example.org:443`).
   - It uses pasta networking and forwards the ports of `localhost` URLs (your Forgejo, an Ollama on the host) to the host, so your clones' remotes still match. For these it uses IPv4 only (`-4`).

   A proxy that your host needs to reach the internet (`HTTPS_PROXY`) isn't used in the containers.

   Only the `FORGEJO_ASK_*` and `ANTHROPIC_*` variables and the key variables that `FORGEJO_ASK_MODELS` names are passed in, by name, so their values don't appear in the process list.
4. Stop it with Ctrl-C, which stops both containers. If one of them ends, the launcher stops the other. `podman volume rm forgejo-ask-data forgejo-ask-sockets` removes everything the backend kept.

After an update, run `npm run build:container` again: the launcher and the image must come from the same version.

## API

The backend's HTTP API is versioned under `/v1`. Every request needs the shared secret (`x-forgejo-ask-secret`) and an allowed Forgejo origin.

A question's `origin` field, and the `origin` query parameter of the `/v1/repos/…` routes, name the Forgejo instance the repository is on (the page's origin). An origin that `FORGEJO_ASK_ALLOWED_ORIGIN` doesn't list gets `400`. It may be missing only while the backend serves a single instance.

| Method and path | What it does |
|---|---|
| `POST /v1/questions` | A thread's first question, or a follow-up without an agent session (`diff` mode). Streams the answer as SSE. |
| `POST /v1/sessions/{sessionId}/questions` | A follow-up in an agent session. Streams the answer as SSE. The session id is in the path only: a `sessionId` in the body gets `400`. |
| `DELETE /v1/sessions/{sessionId}` | Resolve: deletes the session, its transcript and its unused checkout. `204`, also for a session the backend doesn't know. |
| `GET /v1/repos/{owner}/{name}/capabilities` | The allowed modes, the default mode, the target kinds (`targets`: `pr`, `commit`, `file`), the models (`{ id, label, retention, modes }`) and the default model, the local clones of the repository (see below) and `repoCacheDays`. |
| `DELETE /v1/repos/{owner}/{name}/cache` | Deletes the repository's cached clone (see "Keeping a repository's clone"). Answers `{ deleted, inUse }`. |
| `DELETE /v1/cache` | Deletes every cached clone. Answers `{ deleted, inUse }`. |

While an answer is open, the backend writes an SSE comment (`: keep-alive`) every 15 seconds. Agents can think for minutes without sending anything, and the comment keeps proxies and the browser extension's background from closing the connection. Clients skip it, as SSE requires.

An unknown path gets `404`, and a known path with the wrong method gets `405` with an `Allow` header.

Every answer stream starts with `{ type: "protocol", version }`, the version of the wire protocol (`AskProtocol.VERSION` in `app/shared/src/AskProtocol.ts`). The userscript compares it with its own version. When they differ, it stops the request and says whether the backend or the userscript is the older one. A backend that sends no `protocol` event counts as version 1. In the other direction, every question body carries the userscript's `protocol` version. The backend answers `400` before anything streams when it differs from its own, and the error names the side to update. A body without `protocol` counts as version 1. The version travels in the body, not in a header: an older backend's CORS preflight doesn't allow new headers, so the browser would block the request. The version goes up only for a change an older counterpart can't handle. An added optional field or event keeps it, because both sides ignore what they don't know.

A question's `target` says what it is about (`app/shared/src/QuestionDto.ts`):
- `{ kind: "pr", pr, title, description }`: a pull request.
- `{ kind: "commit", sha, title, message }`: a single commit. `sha` is the full sha.
- `{ kind: "file", refKind, ref, sha, text? }`: a file view on a branch, tag or commit. It needs a `filePath`, has no `diff` or `hunk`, and sends the file's text in `text` for the `diff` mode.

`checkout` fetches a commit or file view by the page's sha, so the agent reads the code the page showed even if the branch has moved since. A follow-up must be about the same repository and target as its session (`400` otherwise). A body without `target` is a PR question from an older userscript, which sends `pr`, `prTitle` and `prDescription` instead. The userscript still sends those three next to a PR target, so it keeps working with an older backend.

## Verify it yourself

You don't have to take our word for what Forgejo Ask does. Each check below says what it shows, and what it doesn't.

### The userscript is the code you can read

The built file isn't minified and contains no third-party package, so you can read it in the userscript manager before you install it. Its header limits what it may do:

- `@match`: the pages it runs on. By default none: `forgejo.invalid` can't exist. The matches you add in the userscript manager aren't in the file.
- `@grant`: the manager functions it may call: `GM_xmlhttpRequest` for requests, `GM_getValue`, `GM_setValue` and `GM_deleteValue` for its settings, `GM_registerMenuCommand` for the menu entry.
- No `@updateURL` or `@downloadURL`: it names no address where the manager could fetch another version.
- `@connect 127.0.0.1` and `localhost`: the only hosts `GM_xmlhttpRequest` may reach. Managers enforce this more or less strictly. Every request to the backend goes through it, so the shared secret never passes through the page's own `fetch`, which the page's scripts could replace. The userscript uses that `fetch` only for the Forgejo site itself. So look at its requests as well (below).

To check that a build matches the source, rebuild it from its release tag in a fresh clone and compare the checksums:

```
git checkout userscript@<version>
npm run in-container -- npm ci
npm run in-container -- npm run build:userscript
sha256sum app/client/userscript/dist/forgejo-ask.user.js
```

The same tag gives the same bytes, wherever the clone lies. The clone needs the tags and the whole history, since `@version` comes from them, and `FORGEJO_ASK_MATCH` must be what it was for the build you compare with (unset for the default). The checksum shows that the file comes from that source, not that the source is harmless.

### What the userscript sends and stores

**Requests.** There are two kinds, and they show up in different places:

- `GET` requests to the Forgejo page's own site: the PR's `.diff` and its conversation page (for the title and description), a commit's `.diff`, or the raw file of a file view. They are in the Network panel of the browser's developer tools on the Forgejo page.
- to your backend's `/v1/…`: the capabilities, your questions, and the deletes when you resolve a thread or clear cached code. A question's request body holds everything that was sent. The page's Network panel doesn't show them, because they don't come from the page.

The browser extension sends every request to the backend from its background. Inspect that: **Inspect** on `about:debugging` → **This Firefox**, or the **service worker** link on `chrome://extensions`.

The userscript sends them through `GM_xmlhttpRequest`, on http and https pages alike. Inspect the userscript manager's own background page: from `about:debugging` in Firefox, or from the manager's entry on `chrome://extensions` in Chrome.

**Show request.** For a single question you don't need the developer tools. "Show request" under a question in the panel shows the request as it went to the backend: the URL, the headers with the secret's value hidden, and the JSON body, only indented. It is there while the panel is open, for the questions you asked since you opened it. It is kept in memory only, and closing the panel drops it. It is the userscript's own account of what it sent; the developer tools check it independently.

**Storage.**

| Where | Keys | What they hold |
|---|---|---|
| The userscript manager's storage | `backendUrl`, `secret`, `defaultMode`, `defaultModel`, `showPageButton`, `showFileButtons` | the settings, including the shared secret |
| | `repo:{owner}/{name}` | one repository's settings |
| | `trustedOrigins`, `offOrigins`, `originsToPurge` | the trusted and switched-off sites, and the sites whose threads are still to be deleted |
| The extension's storage | the same keys, and `site:{origin}` | the same settings, and one entry per added site |
| The Forgejo site's `localStorage` | `forgejo-ask:…` | the open threads, with questions, answers and the names of the files the agent read; Resolve deletes them |
| | `forgejo-ask-resolve:{sessionId}` | sessions the backend still has to delete; an id only |

### What the agent read

In the agent modes, each answer in the panel starts with a collapsed line such as "4 tool calls, 1 denied". It lists what the agent asked for: the files it read, and the patterns it searched for and where. "denied" marks a call the backend refused, for example a file outside the checkout. The list holds names only, not what the agent found. It comes from the backend's own check of every call before it runs, so it shows what Claude Code asked the backend to allow, not anything Claude Code might do without asking.

### The backend's audit log

Set `FORGEJO_ASK_AUDIT=on` in `.env` and restart the backend. Its output then has a few lines per question, for example:

```
question 1: mode checkout, model opus, repo "https://forgejo.example.org/demo/app", PR 12, file "src/Greeter.ts", line 3 (right)
question 1: characters received: question 24, history 0 in 0 turns, title and description 51, hunk 210, diff 1830
question 1: allowed Read "src/Greeter.ts"
question 1: denied Read "../.env"
question 1: done
```

It never holds the question, the diff, a file's content or the answer. It does hold file names and the agent's search patterns, and a pattern may repeat a word from your question or your code. The sizes count what the browser sent to the backend, not what the backend sends to the model; the next check shows that. A tool call made right before a question is stopped or fails may be missing. The lines go to the backend's output only, which systemd or podman may keep. The log is off by default.

### What the backend sends to the model

Put a recording proxy between the backend and the model provider, for example [mitmproxy](https://mitmproxy.org/):

1. Start it, here in a container on port 8790:
   ```
   podman run --rm --env PYTHONUNBUFFERED=1 --publish 127.0.0.1:8790:8080 docker.io/mitmproxy/mitmproxy mitmdump --mode reverse:https://api.anthropic.com --set flow_detail=4
   ```
2. Set `ANTHROPIC_BASE_URL=http://127.0.0.1:8790` in `.env` and restart the backend. An entry in `FORGEJO_ASK_MODELS` with its own `baseUrl` ignores that variable: change the entry's `baseUrl`, and the host after `reverse:`, instead.
3. Ask a question. The proxy prints every request in full, headers and body. The answer may arrive all at once instead of word by word.
4. Remove the setting and restart the backend. **The proxy's output contains your code and your API key**, so keep it on your machine and delete it afterwards.

This covers `diff` as well as the agent modes, where each step of the agent is a request that holds the files read so far.

**What this proxy doesn't show.** In the agent modes the backend runs Claude Code, Anthropic's own program, whose source isn't public. Besides answering, it does two things by default, and the backend turns both off:

- It sends further model requests that hold your question and the diff, only to give the session a name. These would go through the proxy, so you would see them there.
- It connects to Anthropic directly, whatever `ANTHROPIC_BASE_URL` says. Its [documentation](https://code.claude.com/docs/en/data-usage) lists usage metrics, which go to Anthropic and to a third-party logging service.

The backend always starts Claude Code with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, so you don't have to set anything. This relies on Claude Code respecting the variable, which the next check shows.

To see which hosts Claude Code and git contact when you use `npm run start:backend`, start a second proxy without `--mode` on another port, and start the backend with `HTTPS_PROXY` set to its address and `NO_PROXY=127.0.0.1,localhost`. `api.anthropic.com` shouldn't appear in its list, since the model requests go to the first proxy; `registry.npmjs.org` may, from npm's own update check. It lists the hosts, not the contents, since the programs don't accept its certificate; connections it breaks this way fail, so use it only for the check.

### What else the backend contacts

Only your Forgejo: `git fetch` for `checkout`. The backend itself sends no telemetry. With `npm run start:backend`, that list comes from the code and nothing enforces it.

With `npm run start:container` it is enforced: the backend's container has no network, and the gateway lets it reach only the hosts it logs at startup. That holds whatever the backend or Claude Code tries. To see it, start the container and try another host from inside:

```
podman exec forgejo-ask-backend git ls-remote https://example.org/a/b.git
```

It fails with `CONNECT tunnel failed, response 403`, and the output of `start:container` shows `denied example.org:443`. This limits where data can go, not what is sent to the allowed hosts; the recording proxy above shows that.

### Where the backend's package comes from

Each release from 0.8.1 on holds two files: the package `forgejo-ask.tgz` and its build attestation `forgejo-ask.tgz.sigstore.json`. The attestation is a statement, signed by GitHub while the release workflow runs, that `.github/workflows/release-backend.yaml` of this repository built exactly this file from the release's tag. It is also in Sigstore's public log.

`install.sh` and `forgejo-ask update` check it before they unpack anything, and stop if it is missing or doesn't fit:

- the attestation must be for the downloaded file (its SHA-256), signed for that workflow in this repository, run from the tag `backend@<version>`
- the version in the package must be the one of that tag, and the one you named, if you named one

[cosign](https://github.com/sigstore/cosign) does the check in a container of its own, from an image pinned by its digest. That image is about 150 MB, is downloaded from `ghcr.io` and is removed again afterwards, unless you had it before. cosign also fetches Sigstore's public keys from `tuf-repo-cdn.sigstore.dev`.

To check a package by hand, with GitHub's own tool:

```
gh attestation verify forgejo-ask.tgz --repo mandano/forgejo-ask
```

What this shows: the package wasn't uploaded by hand or swapped in the release, for example with a stolen access token. What it doesn't show: that the source at that tag is harmless, or that the tag is one the maintainers meant to publish. Whoever can push a tag can have the workflow build it. Nor does it stop an older release from being offered as the latest. A package from an npm registry (`FORGEJO_ASK_NPM_REGISTRY`) isn't checked at all, and `install.sh` itself is only as trustworthy as the place you got it from, so read it first.

## Versions

The backend, the userscript and the two browser extensions each have their own version and a tag per release, such as `backend@0.1.1`. Only the backend has [GitHub releases](https://github.com/mandano/forgejo-ask/releases), since `install.sh` and `forgejo-ask update` download it from there. They can be updated one at a time: when the backend and the browser side no longer understand each other, the panel says which of the two is older.

## Contributing and security

`CONTRIBUTING.md` describes how to report a bug, propose a change and run the tests. `SECURITY.md` has the threat model and says how to report a vulnerability privately.

## License

Copyright (C) 2026-2027 mandano

GNU General Public License, version 3 or later (`LICENSE`), with an additional permission under section 7 (`LICENSE-EXCEPTION.md`): you may convey this program combined with Anthropic's Claude Agent SDK and Claude Code, which are not free software, without their source code.

Those two are proprietary packages under Anthropic's own terms (the Commercial Terms of Service). `npm install` downloads them from npm; this repository and its releases don't contain them.

The gear icon in the panel comes from GitHub's Octicons (MIT). `THIRD-PARTY-NOTICES.md` has its notice, and the browser extensions carry that file with the two licence files.
