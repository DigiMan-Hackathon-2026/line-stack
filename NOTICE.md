# Notices

line-stack is an unofficial project. It is not affiliated with or endorsed by LY Corporation or Cursor (Anysphere). LINE is a trademark of LY Corporation.

## Included third-party work

| Component | Where | Source | License |
|---|---|---|---|
| pstack 0.15.48 (skills, agents, docs, harness generator) | `pstack/`, `harness/pstack/`, `scripts/generate-pstack-harness-trees.mjs` | [cursor/plugins](https://github.com/cursor/plugins) at `b7b93c3`, by Lauren Tan | MIT, see [`pstack/LICENSE`](pstack/LICENSE) |

What line-stack changed in these files is listed in [`UPSTREAM.md`](UPSTREAM.md).

## Used but not redistributed

These are installed by the user and are not part of this repository.

| Component | Used for | Source |
|---|---|---|
| `abgne/line-dev` (`messaging-api` skill) | LINE Messaging API reference while building `examples/hello-bot`. Installed with `npx skills add abgne/line-dev --skill messaging-api` (pinned in `examples/hello-bot/skills-lock.json`; the files are gitignored) | [skills.sh `abgne/line-dev`](https://skills.sh) |
| LINE Bot MCP Server | Channel operations (rich menus, quota) | [line/line-bot-mcp-server](https://github.com/line/line-bot-mcp-server) |
| mobile-mcp | Driving the Android phone | [mobile-next/mobile-mcp](https://github.com/mobile-next/mobile-mcp) |
| `@line/bot-sdk` and other npm packages | `examples/hello-bot` dependencies | npm, see `examples/hello-bot/package-lock.json` |

Planned for Phase 7: the `abgne/line-dev` references and hookdeck's `line-webhooks` skill inside `line-mode/references/`. Their licenses will be checked and added to the first table when they are included.
