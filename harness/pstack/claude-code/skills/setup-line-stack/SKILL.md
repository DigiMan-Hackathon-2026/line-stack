---
name: setup-line-stack
description: "First-run setup for line-stack: checks this PC, the Android phone and the LINE bot's .env (read-only), connects mobile-mcp and the LINE Bot MCP, and runs setup-pstack for model choices. Use for /setup-line-stack, \"set up line-stack\", or when line-mode's tools are missing."
---

# Setup line-stack

Gets a new user from "plugin installed" to "line-mode can prove a reply on the phone". Every check is read-only; anything to install or click is the user's, with exact steps for this OS. `<skills>` below is the absolute path of the folder that holds this skill.

## Rules

- **Never print secrets.** Read `.env` only through the scripts and shell variables below. Never `cat` it, never run `claude mcp get` (it shows env values), never ask for a token in chat (**principle-line-keep-secrets-server-side**).
- **Detect, don't assume.** The bot's display name, the test account and the phone differ per user.
- The phone must be logged in to a **test account** whose only friend is the bot, never a personal account. Ask once; do not inspect the chat list to check.

## 1. Check the environment (read-only)

From the bot root (the folder with the bot's `package.json` and `.env`; with no bot yet, from the folder it will live in):

```bash
npx tsx "<skills>/create-line-verification-skill/scripts/check-env.ts"   # --device SERIAL if several phones
echo "exit=$?"
```

This is the same check `create-line-verification-skill` runs: node, adb, cloudflared, the bot's dependencies, the phone (connected, LINE installed, animations off, stay awake, no screen lock), `.env` keys, token validity and "Use webhook". Each failing row prints a `fix:` line for this OS.

| Exit | Do |
|---|---|
| 0 | continue |
| 1 | walk the user through each `fix:` line, rerun until 0. With no bot yet, only the bot and `.env` rows may fail: continue, and **New bot setup** in `line-mode` creates them |
| 10 | the user acts on the phone or console (accept USB debugging, unlock, turn on the webhook), then rerun |
| 30 | only an emulator is connected: not supported yet, stop |

Then confirm `.env` is ignored: `git check-ignore -q .env && echo ignored`. If it is not, add it to `.gitignore` before anything else.

## 2. Connect the two MCP servers

Run `claude mcp list` and look for `mobile-mcp` and `line-bot`, both connected. For each one missing, give the user these commands to run in the bot root (Git Bash on Windows; on macOS drop `cmd /c` and `MSYS_NO_PATHCONV`):

```bash
export MSYS_NO_PATHCONV=1   # Windows Git Bash only: keeps /c from turning into a path

# mobile-mcp drives the phone
claude mcp add -s local mobile-mcp -- cmd /c npx -y @mobilenext/mobile-mcp@latest

# LINE Bot MCP: the token comes from .env without being shown.
# DESTINATION_USER_ID is the test account's userId (source.userId in the bot's event log after
# the first message); leave it out until the bot has received one.
T=$(grep '^LINE_CHANNEL_ACCESS_TOKEN=' .env | cut -d= -f2- | tr -d '\r')
claude mcp add -s local line-bot -e CHANNEL_ACCESS_TOKEN="$T" -- cmd /c npx -y @line/line-bot-mcp-server >/dev/null
unset T
```

`-s local` keeps the settings in the user's `~/.claude.json`, out of the repo. Claude Code must be restarted before the new tools appear. After the restart, check: `mobile_list_available_devices` lists the phone, and `get_rich_menu_list` answers (an empty list is fine).

The LINE Bot MCP is optional for verify-bot (its scripts call the API through the SDK). Without it, say so and continue.

## 3. Choose models

Read [`../setup-pstack/SKILL.md`](../setup-pstack/SKILL.md) and follow it. line-mode's subagents read the same per-role rule as poteto-mode.

## 4. Report

A table with one row per item: environment check (exit code), `.env` ignored, mobile-mcp, LINE Bot MCP, models rule, plus what the user still has to do. Then the next step: no bot yet, or no `.claude/skills/verify-bot/` → `/line-stack:line-mode` with "새 봇 세팅" (**New bot setup**); otherwise `/line-stack:line-mode` with the feature to build.
