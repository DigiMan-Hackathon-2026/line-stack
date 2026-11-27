# hello-bot verification map

Maintained source for verifying what a LINE user sees from hello-bot. Read this index, then use the feature file as the recipe. The harness is mobile-mcp on device `R3KYB00KQJP` plus the scripts in `../scripts/`.

## Baseline preconditions

- `launch.ts` printed `READY` in this run, and `doctor.ts` exits 0.
- The phone is unlocked and shows (or can open) the `devtest` chat.
- The default rich menu is `hello-bot-ping` (Doctor checks it).
- Never drive an instance this run did not launch.

## Driving conventions

- Find elements with `mobile_list_elements_on_screen` by resource id and text. Tap by ref (`@eN`) when listed. After one ref-based pass in a session, the feature's fast path (fixed coordinates from `../profile.md`, one listing at the end) is allowed.
- The rich menu is a single ImageView. Tap it by coordinates from `richmenu-tap.ts`.
- Type English only (Korean input is unverified).
- Identify this run's reply by its place: the bot bubble directly below this run's user bubble (the newest one). Only an action that shows no user bubble (a postback without displayText) is identified by the ISO time in its reply being later than `since`. Older replies stay in the chat.
- Every recipe follows the Drive ④ skeleton in `../SKILL.md`.

## Proof and skip reporting

- Proof = `screen.png` + `log-entry.json` in the run's evidence dir, and screen text == log `reply`.
- Report the feature id and the dir with every result.
- If the device step was not run, say `실기기 검증 미실행` with the Doctor row that blocked it. Never report the fake-webhook step as device verification.

## Feature entry contract

Each feature file has an H1, one paragraph of user-visible behavior, then exactly: `Sub-features`, `How to get to it (user POV)`, `Driving it with mobile-mcp`, `Gotchas`.

## Features

- [hello reply](./hello.md): typing `hello` gets a timestamped greeting.
- [help reply](./help.md): typing `help` gets the one-line command list (no time in it).
- [rich menu ping](./richmenu-ping.md): tapping the rich menu gets a timestamped `pong`.
- [menu quick reply](./menu.md): typing `menu` shows `hello` / `help` / `ping` quick reply buttons; each tap gets that command's reply.
