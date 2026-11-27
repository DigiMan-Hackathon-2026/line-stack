# help reply

When a user sends `help` in the devtest chat, the bot replies with one fixed line listing what it understands: `Commands: hello (greeting with the time), help (this list). Tap the rich menu to get pong.` Matching ignores case and surrounding spaces; `help me` or any other text gets no help reply. The reply has no time, so this run's reply is the bot bubble directly below this run's `help` bubble.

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
- **See the reply.** Within ~5 s read the bot bubble directly below the newest user bubble `help`, whatever it says. Expected to match `^Commands: hello \(greeting with the time\), help \(this list\)\. Tap the rich menu to get pong\.$`. No bot bubble below it yet → keep polling.
- **Fast path** (after one ref-based pass this session; coordinates from `profile.md`). Start condition: the latest listing shows the `Menu` bar (`chat_ui_oa_bottombar_keyboard_button` listed) and no soft keyboard. If the chat is in message-box or keyboard mode, its first tap would hit the wrong control: use the ref-based steps instead. One `mobile_batch_commands` with tap `76,2119` → tap `529,1237` → `mobile_type_keys` `help` → tap `1002,1237` → `delay` (`milliseconds: 3000`) → `mobile_save_screenshot` `<dir>/screen.png`, `listElementsAtEnd: true`. In that listing confirm the header is `devtest`, the newest user bubble is `help`, then read the bot bubble directly below it.
- **Proof.** `mobile_save_screenshot` → `<dir>/screen.png`, then:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text help --expect '^Commands: hello \(greeting with the time\), help \(this list\)\. Tap the rich menu to get pong\.$'
  ```
  Pass when exit 0 and the printed `reply` equals the bubble text exactly.

## Gotchas

- Sending by tapping `전송` is the verified path. `submit: true` (Enter key) has not been tried.
- Older exchanges (even the same `help` and the same reply) stay on screen. This run's user bubble is the newest (lowest) one, and its reply is the bot bubble right under it; the log check proves the message arrived in this run (`receivedAt` after `since`). Never pick a bubble because it has the expected text: a broken reply would make you land on an older correct one.
- LINE renders dates and numbers in bubbles as blue links. The element `text` is unaffected.
- Every `help` reply is identical, so an older `help` exchange looks exactly like this run's. Only the position under the newest user bubble and the log check (`receivedAt` after `since`) tell them apart.
