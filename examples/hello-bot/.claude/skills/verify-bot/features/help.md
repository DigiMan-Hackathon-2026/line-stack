# help reply

When a user sends `help` in the devtest chat, the bot replies with one line listing what it understands: `Commands: hello (greeting with the time), help (this list). Tap the rich menu to get pong.` Matching ignores case and surrounding spaces; `help me` or any other text gets no help reply.

## Sub-features

- `help-reply` replies with the fixed command list.
- `help-ignore` sends nothing for text that only contains `help`.

## How to get to it (user POV)

- Open the devtest chat, type `help` in the message box, tap send.

## Driving it with mobile-mcp

Preconditions:

- Baseline preconditions in `README.md` hold.
- `evidence.ts start help` printed `dir` and `since`.

- **Open the box.** If the chat shows the `Menu` bar (rich menu mode), tap the keyboard toggle `id=jp.naver.line.android:id/chat_ui_oa_bottombar_keyboard_button` to switch to the message box (skip if the message box is already showing). Then tap `EditText` `label="메시지 입력"` (`id=...:id/chat_ui_message_edit`).
- **Type.** `mobile_type_keys` text `help`, `submit: false`. The box shows `text="help"` and the send button `id=...:id/chat_ui_send_button_image` changes to `label="전송"`.
- **Send.** Tap the `전송` button. A user bubble `help` appears at the bottom.
- **See the reply.** Within ~5 s read the newest bot bubble, whatever it says. It must sit below the new `help` user bubble. Expected to equal the command list above.
- **Fast path** (after one ref-based pass this session; coordinates from `profile.md`). Same start condition and taps as the `hello` fast path, typing `help` instead of `hello`. In the final listing confirm the header is `devtest`, the newest user bubble is `help`, then read the newest bot bubble below it.
- **Proof.** `mobile_save_screenshot` → `<dir>/screen.png`, then:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text help --expect '^Commands: hello \(greeting with the time\), help \(this list\)\. Tap the rich menu to get pong\.$'
  ```
  Pass when exit 0 and the printed `reply` equals the bubble text exactly.

## Gotchas

- The help reply has no timestamp, so the generic "ISO time later than `since`" rule cannot tell an old help bubble from a new one. Freshness comes from two facts instead: the bot bubble sits below the `help` user bubble you just sent, and `evidence.ts check` finds a log entry with that reply after `since`. Both must hold.
- Sending by tapping `전송` is the verified path. `submit: true` (Enter key) has not been tried.
