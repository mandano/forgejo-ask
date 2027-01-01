# Listing on addons.mozilla.org

The texts of the add-on's page on addons.mozilla.org. `npm run submit:firefox-extension` sends them with every listed version: for each `## ` heading below, the first fenced block under it. So don't rename a heading, and keep one block per section. Keep the texts true to `Readme.md`, section "Requirements". They are plain text with bare links, so they need no markup.

## Summary

Mozilla allows 250 characters.

```text
Privately ask an AI agent about a line, a file or a whole pull request on your Forgejo. Needs the self-hosted Forgejo Ask backend on your own Linux computer and a model API key. Nothing is posted to Forgejo.
```

## Description

```text
Forgejo Ask adds an "Ask" button to the code on your Forgejo: in a pull request's "Files changed", on a commit and in a file view. Ask about a line, a file or the whole change, and the answer appears right there. Only you see it. Nothing is posted to Forgejo.

THIS ADD-ON DOES NOT WORK ON ITS OWN

It needs the Forgejo Ask backend, a small free program that you install on the same computer as Firefox. The add-on talks to it at 127.0.0.1 or localhost only. There is no hosted service and no account with us.

What you need:

- The Forgejo Ask backend: https://github.com/mandano/forgejo-ask
- Linux with rootless podman 4.9.3 or newer with pasta (package "passt") to run it, and systemd to install it permanently. Windows and macOS aren't supported.
- A Claude API key from Anthropic, billed per use. A Claude subscription doesn't work. Other providers and local models can be used too, but they answer from the diff or the file shown only.
- Forgejo 15 or 17. Nothing has to be installed on the Forgejo server.

SETUP

1. Install the backend with its installer, as described at https://github.com/mandano/forgejo-ask#quickstart. At the end it prints an address and a shared secret. To try it first without installing the backend, run "sh install.sh --try": it runs in your terminal until you press Ctrl-C and then removes itself.
2. Click the add-on's toolbar button, choose "Manage sites" and add your Forgejo. The add-on runs on no other site.
3. Open a pull request's "Files changed" there, choose the toolbar button, then "Settings", and enter the address and the secret. Reload the page.
4. Hover a line of the diff and click "Ask".

WHAT THE AGENT CAN SEE

With a Claude model, the agent can read a checkout of the repository, so it can answer questions such as "who else calls this?". It can read and search files, but not change them or run commands. You can also limit a thread to the diff.

PRIVACY

Your code leaves your computer. Your question, the diff or file, the pull request's title and description and every file the agent reads go from your backend to the model provider you configured: Anthropic's Claude API, unless you choose another. Check with your organisation before you use it on code that isn't yours.

The add-on itself sends your questions and the code they are about only to your own backend. It has no analytics. Threads are kept in your browser until you click "Resolve", which also deletes the agent's session and transcript from the backend.

Forgejo Ask is free software (GPL-3.0-or-later, with an additional permission). Source code, documentation and bug reports: https://github.com/mandano/forgejo-ask

Unofficial. Not affiliated with or endorsed by the Forgejo project, Codeberg e.V., Anthropic or Mozilla.
```

## Privacy policy

The two paragraphs below "PRIVACY" in the description, word for word. A test compares them.

```text
Your code leaves your computer. Your question, the diff or file, the pull request's title and description and every file the agent reads go from your backend to the model provider you configured: Anthropic's Claude API, unless you choose another. Check with your organisation before you use it on code that isn't yours.

The add-on itself sends your questions and the code they are about only to your own backend. It has no analytics. Threads are kept in your browser until you click "Resolve", which also deletes the agent's session and transcript from the backend.
```

## Homepage

```text
https://github.com/mandano/forgejo-ask
```

## Licence name

Mozilla's list of licences has GPL-3.0-only, but no GPL-3.0-or-later. So the listing names a licence of its own.

```text
GPL-3.0-or-later with an additional permission
```

## Licence text

The GPL's notice, then the permission of `LICENSE-EXCEPTION.md` without its markup. A test checks that every line of the permission is here.

```text
Forgejo Ask is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version, with the additional permission below.

Forgejo Ask is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

The full text of the GNU General Public License, version 3, is in the file LICENSE inside this add-on and at https://www.gnu.org/licenses/gpl-3.0.txt. The additional permission is in the file LICENSE-EXCEPTION.md inside this add-on and is repeated here.

ADDITIONAL PERMISSION UNDER GNU GPL VERSION 3 SECTION 7

If you modify this Program, or any covered work, by linking or combining it with any of the following libraries (or a modified version of them), containing parts covered by the terms of Anthropic PBC's license for them (at the time of writing, Anthropic's Commercial Terms of Service), the licensors of this Program grant you additional permission to convey the resulting work:

- the Claude Agent SDK (the npm package @anthropic-ai/claude-agent-sdk), including the Claude Code binary it contains and its platform-specific packages (@anthropic-ai/claude-agent-sdk-<platform>);
- Claude Code (the npm package @anthropic-ai/claude-code, and its platform-specific packages).

The Corresponding Source for a non-source form of such a combination need not include the source code of those libraries.

This permission covers only those libraries. It does not grant any right to those libraries themselves: their use and redistribution remain governed by Anthropic PBC's terms for them.
```

## Note for the reviewer

Only Mozilla's reviewers see it. `{version}` becomes the submitted version.

```text
This add-on does nothing on its own: it needs the self-hosted Forgejo Ask backend on the same computer (http on 127.0.0.1 or localhost) and a Forgejo site that the user adds under "Manage sites". Backend and instructions: https://github.com/mandano/forgejo-ask (section "Quickstart"; "sh install.sh --try" runs it without installing). The bundle is built with esbuild and not minified. The source archive is attached; BUILD.md in it has the build steps, and the build is reproducible from the tag firefox-extension@{version} of that repository.
```
