---
name: principle-line-keep-secrets-server-side
description: "Apply whenever a channel secret, channel access token, or user ID is near code, logs, output, screenshots, or a commit. Secrets stay in the server's .env; nothing prints or commits them."
disable-model-invocation: true
---

# Keep Secrets Server-Side

The channel secret and access token live in the bot's `.env`, which is gitignored, and only server code reads them. Never echo them, paste them into chat, put them in a URL, a log line or an error message, or ask the user to paste one. Scripts load them from the file.

User IDs identify real people. Mask them in output and logs you show (`U…99bd`). Keep `logs/`, `artifacts/` and `.verify-bot/` gitignored, because evidence can contain them. If a secret leaks, say so at once and tell the user to reissue it in the LINE Developers Console.
