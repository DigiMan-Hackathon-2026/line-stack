### New bot setup

**From an empty folder (or a bot without verify-bot) to a bot whose replies are proven on the phone.** Copy these steps into the todolist tool first. Console work is the human's: give exact steps, wait, check again.

1. **Check the environment** (read-only). Run the `setup-line-stack` checks: `npx tsx "<skills>/create-line-verification-skill/scripts/check-env.ts"` from the bot root, with `<skills>` the absolute path of the folder that holds `line-mode`. Walk the user through every `fix:` line until it exits 0, or 1 only because the bot does not exist yet.
2. **Channel and secrets** (human). In LINE Developers Console: a provider, a Messaging API channel, the channel secret (Basic settings), and a long-lived channel access token (Messaging API tab). The user writes both into the bot's `.env` as `LINE_CHANNEL_SECRET` and `LINE_CHANNEL_ACCESS_TOKEN`. Never ask them to paste a value into chat (**principle-line-keep-secrets-server-side**). Add the bot as a friend from the **test account** on the phone, never a personal account.
3. **Scaffold to the bot contract.** Read `create-line-verification-skill`'s Bot contract and build exactly that: Node/TypeScript with `@line/bot-sdk` and `tsx`, a health route, a webhook route that verifies the signature over the raw body before anything else (**principle-line-verify-the-signature-first**) and answers 200 at once (**principle-line-reply-tokens-are-single-use**), dedupe on `webhookEventId` (**principle-line-dedupe-webhook-events**), the JSON-lines event log, and `.gitignore` for `.env`, `logs/`, `artifacts/`, `.verify-bot/`. Start with one reply (for example `hello` → a greeting with the event time). `references/hookdeck-line-webhooks/` has a tested Express handler to compare against.
4. **Tests.** Signature pass and fail, the reply rule, dedupe. A signed fake-webhook script makes verify-bot's Drive ② possible: add one.
5. **Webhook on** (human). Turn on "Use webhook" in the console. The URL itself is set by verify-bot's Launch on every run, because the cloudflared quick tunnel changes address.
6. **Generate verify-bot.** Read `../create-line-verification-skill/SKILL.md` and follow its steps 1–5. Its step 5 proves the first reply on the phone.
7. **Write the repo rules.** Add a `CLAUDE.md` to the bot saying: run verify-bot before reporting a reply change as done, add a `features/` file for each new feature, regenerate on Doctor exit 20, never print `.env` values.
8. **Commit** the bot and verify-bot (`artifacts/` and `.verify-bot/` stay ignored).

**Reply:** the channel's bot name, the checks that passed, the proof run's evidence dir and screenshot, and what the human still has to do, if anything.
