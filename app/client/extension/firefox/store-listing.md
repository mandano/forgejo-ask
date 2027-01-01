# Listing on addons.mozilla.org

The texts to paste into the add-on's page in Mozilla's Developer Hub. The upload doesn't read this file. Keep them true to `Readme.md`, section "Requirements". The description is plain text with bare links, so it needs no markup.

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
