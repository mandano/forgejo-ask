# forgejo-ask

The local backend of Forgejo Ask, which answers private questions about code on a Forgejo page. The browser extension or the userscript talks to it. This package is meant to run in a container without network access, next to a gateway that lets it reach only your model provider and your Forgejo. It isn't a library.

Unofficial. Not affiliated with or endorsed by the Forgejo project, Codeberg e.V. or Anthropic.

## Installing

The project's `install.sh` does it all: it builds the image from this package, starts it as a systemd user service and adds the command `forgejo-ask`. `install.sh --try` runs it in the terminal instead and removes it afterwards. By hand:

Download `forgejo-ask.tgz` from a [release](https://github.com/mandano/forgejo-ask/releases), unpack it and install its dependencies inside it:

```
tar xzf forgejo-ask.tgz
cd package
npm ci --omit=dev
```

Don't use `npm install` with the package itself: npm then ignores the locked versions or downloads the Agent SDK's binaries for every platform.

## Licenses

GPL-3.0-or-later, with the additional permission in `LICENSE-EXCEPTION.md`. This package contains only Forgejo Ask's own code. Installing its dependencies downloads the Claude Agent SDK, including the Claude Code binary, from Anthropic's package. Those are proprietary and covered by Anthropic's Commercial Terms of Service.
