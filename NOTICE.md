# Notices

line-stack is an unofficial project. It is not affiliated with or endorsed by LY Corporation or Cursor (Anysphere). LINE is a trademark of LY Corporation.

## Included third-party work

| Component | Where | Source | License |
|---|---|---|---|
| pstack 0.15.48 (skills, agents, docs, harness generator) | `pstack/`, `harness/pstack/`, `scripts/generate-pstack-harness-trees.mjs` | [cursor/plugins](https://github.com/cursor/plugins) at `b7b93c3`, by Lauren Tan | MIT, see [`pstack/LICENSE`](pstack/LICENSE) |
| `messaging-api` skill (LINE Messaging API reference, Flex examples) | `pstack/skills/line-mode/references/line-dev-messaging-api/` (and its copy in `harness/pstack/`) | [abgne/line-dev](https://github.com/abgne/line-dev) `skills/messaging-api` at `587f74a` | Apache-2.0, see `LICENSE` in that folder |
| `line-webhooks` skill (webhook verification reference and example handlers) | `pstack/skills/line-mode/references/hookdeck-line-webhooks/` (and its copy in `harness/pstack/`) | [hookdeck/webhook-skills](https://github.com/hookdeck/webhook-skills) `skills/line-webhooks` at `3a0061b`, © 2026 Hookdeck | MIT, see `LICENSE` in that folder |

What line-stack changed in the pstack files is listed in [`UPSTREAM.md`](UPSTREAM.md). The two LINE reference skills are copied unchanged, except that each `SKILL.md` is renamed `INDEX.md` so Claude Code does not load it as a separate skill inside `line-mode`.

## Used but not redistributed

These are installed by the user and are not part of this repository.

| Component | Used for | Source |
|---|---|---|
| `abgne/line-dev` (`messaging-api` skill) | LINE Messaging API reference while building `examples/hello-bot`. Installed with `npx skills add abgne/line-dev --skill messaging-api` (pinned in `examples/hello-bot/skills-lock.json`; the files are gitignored). The same version is also included in `line-mode` (table above) | [skills.sh `abgne/line-dev`](https://skills.sh) |
| LINE Bot MCP Server | Channel operations (rich menus, quota) | [line/line-bot-mcp-server](https://github.com/line/line-bot-mcp-server) |
| mobile-mcp | Driving the Android phone | [mobile-next/mobile-mcp](https://github.com/mobile-next/mobile-mcp) |
| `@line/bot-sdk` and other npm packages | `examples/hello-bot` dependencies | npm, see `examples/hello-bot/package-lock.json` |
