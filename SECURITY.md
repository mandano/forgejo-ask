# Security

## Reporting a vulnerability

Please report it privately, not in an issue: on GitHub, [report a vulnerability](https://github.com/mandano/forgejo-ask/security/advisories/new) in this repository's **Security** tab. Describe what an attacker can do and how to reproduce it, and name the versions of the backend and of the extension or userscript. Leave out real keys, tokens and private code.

Only the newest release of each part gets fixes.

## Threat model

Forgejo Ask runs for one person on their own computer. This section says what it defends against and what it doesn't. "Verify it yourself" in the Readme shows how to check much of it.

### The agent reads text you didn't write

A pull request's title, description, diff and files can come from anyone, and they can contain instructions aimed at the model. **Assume that such a prompt injection can succeed.** The defence is that an injected agent can do little, not that the model resists:

- **Its tools only read.** It has Read, Grep and Glob: no shell, no writing, no web access. Nothing is loaded from the checkout: no settings, hooks, `CLAUDE.md` or MCP servers.
- **Its paths are limited.** The backend checks every call before it runs and denies paths outside the checkout, with links resolved first. The checkout holds only what the commit holds: the agent never reads a folder of yours, so untracked and ignored files (`.env`, keys, build output) are not within its reach. If the check itself fails, the call is blocked.
- **It gets few secrets.** The shared secret, the Forgejo token and other providers' keys aren't in its environment. The key of the thread's own model is, since it needs that to answer.
- **The containers are the boundary** if one of these checks has a gap. The backend's container has no network, a read-only root file system, no capabilities, and sees only its data volume and your `FORGEJO_ASK_LOCAL_ROOTS`, mounted read-only. A second container, the gateway, connects it only to your model providers and, in the agent modes, your Forgejo.

**So run `checkout` in the containers,** as `install.sh` (also with `--try`) and `npm run start:container` do. With `npm run start:backend` there is no such boundary: Claude Code runs as your own user, with your network and the rest of the backend's environment, and only the checks above limit it.

What an injection can still do:

- **Give you a wrong answer,** for example that a malicious change is harmless. An answer doesn't replace a review.
- **Show you a harmful link.** Answers can contain links to any website, and an address can carry text the agent has read. Look at a link's target before you click it. Nothing is loaded from it by itself: answers show no images and no HTML.
- **Read whatever the mode allows,** and so send it to the model provider. Secrets committed to the repository are included.

### Who can use the backend

- It listens on `127.0.0.1` only. Every question, and every request that reads or deletes something, needs the shared secret, and web pages of other origins are refused.
- **Whoever has the shared secret is trusted.** They can spend your API credit, read the code your Forgejo token and local roots give access to, and delete sessions. There are no user accounts; don't share a backend, and don't make its port reachable from other computers.
- Connections to the backend are plain http. They don't leave your computer.
- The browser extension sends your requests from its background. That fetches only the `/v1/…` paths of the backend address in your settings, so a page of an added site can't use it to reach another service on your computer.

### Where the backend comes from

- `install.sh` and `forgejo-ask update` use a package from the releases on GitHub only if its build attestation says that this repository's release workflow built it from the release's tag. A package that was uploaded by hand or swapped in a release is refused. "Where the backend's package comes from" in the Readme has the details.
- **That doesn't cover** a malicious tag or commit in this repository, an older release offered as the latest, a package from an npm registry you name, `install.sh` itself, or the images the build starts from (Node, and Anthropic's npm packages).

### What isn't protected

- **From programs running as your own user.** They can read the podman secrets, which are stored unencrypted (a trial with `install.sh --try` stores none), `.env`, the backend's environment and the browser's profile. The desktop keyring protects keys only while they aren't in use.
- **From the Forgejo site itself.** Open threads are in the site's `localStorage`, and the panel is part of its page. Scripts of that site, and so whoever runs that Forgejo, can read them. The shared secret is not there: it is kept in the extension's or the userscript manager's storage, and requests to the backend are sent by the extension's background or the manager (`GM_xmlhttpRequest`), never through the page's own `fetch`. Add and trust only sites you trust with your questions and answers.
- **From the model provider.** It receives the code and your questions, and its own terms decide what it keeps.
- **From Claude Code itself.** It is Anthropic's program and its source isn't public. In the containers the gateway limits which hosts it can reach.

### Good practice

- Give the backend a Forgejo token that can only read, and only what you ask about.
- Set a spending limit for the API key at the provider.
- Resolve threads you no longer need: that deletes them from the browser and the backend. What the provider received isn't affected.

## In scope

Reports about these are especially welcome:

- the agent reading outside its checkout, such as a file of one of your local clones
- a connection from the backend's container to a host that isn't on the gateway's list
- a website using the backend or learning the shared secret
- an answer running script in the Forgejo page
- a secret in a log, a URL, a process list or an image
- `install.sh` or `forgejo-ask update` using a package that the release workflow didn't build
- anything left behind after Resolve, `forgejo-ask uninstall` or the end of a trial (`install.sh --try`)

A prompt injection that only changes an answer's text is expected, as described above.
