---
name: principle-line-prove-it-on-the-device
description: "Apply before reporting any user-visible LINE bot change as done (a reply, a button, a rich menu, a Flex layout). Done needs the LINE app on the real phone: a screenshot plus the matching webhook log entry from verify-bot."
disable-model-invocation: true
---

# Prove It on the Device

A LINE bot's surface is the LINE app, so that is where a change is proven. Unit tests, the signed fake webhook and API validation are cheap steps on the way (verify-bot Drive ①–③); they never count as the proof. The proof is verify-bot's evidence dir: `screen.png` from the bot chat and `log-entry.json`, with the screen text equal to the log `reply` and the expected pattern.

When the phone step cannot run (no device, locked, Doctor `HUMAN`), say `실기기 검증 미실행` with the reason and the Doctor row that blocked it. Never let a cheaper step stand in for the device under the word "verified".
