# hello-bot

LINE Messaging API bot (Express + `@line/bot-sdk` + TypeScript). Reply rules live in `src/reply-rules.ts`.

## Verification

- 봇 응답 로직을 수정하면 완료 보고 전에 verify-bot을 실행한다. (`.claude/skills/verify-bot/SKILL.md`: Launch → Doctor → Drive → Evidence → Cleanup)
- A user-visible change is done only with device evidence (screenshot + matching webhook log entry). If the phone step could not run, report `실기기 검증 미실행` and why.
- A new user-facing feature also gets a file in `.claude/skills/verify-bot/features/`.
- If Doctor exits 20 (`REGEN`), regenerate verify-bot with `create-line-verification-skill`; never patch it by hand.

## Secrets

Never print or commit `.env` values. Logs, `artifacts/` and `.verify-bot/` are gitignored and may contain userIds.
