# hello reply

When a user sends `hello` in the devtest chat, the bot replies `Hello from bot! <ISO time>`. Matching ignores case and surrounding spaces; any other text gets no reply.

## Sub-features

- `hello-reply` replies with the greeting and the time the event was received.
- `hello-ignore` sends nothing for other text.

## How to get to it (user POV)

- Open the devtest chat, type `hello` in the message box, tap send.

## Driving it with mobile-mcp

Preconditions:

- Baseline preconditions in `README.md` hold.
- `evidence.ts start hello` printed `dir` and `since`.

- **Open the box.** The chat normally opens with the `Menu` bar and the rich menu expanded. Tap the keyboard toggle `id=jp.naver.line.android:id/chat_ui_oa_bottombar_keyboard_button` to switch to the message box (skip if the message box is already showing). Then tap `EditText` `label="메시지 입력"` (`id=...:id/chat_ui_message_edit`).
- **Type.** `mobile_type_keys` text `hello`, `submit: false`. The box shows `text="hello"` and the send button `id=...:id/chat_ui_send_button_image` changes to `label="전송"`.
- **Send.** Tap the `전송` button. A user bubble `hello` appears at the bottom.
- **See the reply.** Within ~5 s read the newest bot bubble, whatever it says. Expected: `Hello from bot! <ISO>` with ISO later than `since`.
- **Fast path** (after one ref-based pass this session; coordinates from `profile.md`): one `mobile_batch_commands` with tap `76,2119` → tap `529,1237` → `mobile_type_keys` `hello` → tap `1002,1237` → delay 3000 → `mobile_save_screenshot` `<dir>/screen.png`, `listElementsAtEnd: true`. In that listing confirm the header is `devtest`, the newest user bubble is `hello`, then read the newest bot bubble.
- **Proof.** `mobile_save_screenshot` → `<dir>/screen.png`, then:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text hello --expect '^Hello from bot! \d{4}-\d{2}-\d{2}T'
  ```
  Pass when exit 0 and the printed `reply` equals the bubble text exactly.

## Gotchas

- Sending by tapping `전송` is the verified path. `submit: true` (Enter key) has not been tried.
- Older `Hello from bot!` bubbles stay on screen. Use the newest bot bubble and check its time against `since`. Never pick a bubble because it has the expected text: a broken reply (e.g. `Helo from bot!`) would make you land on an older correct one.
- LINE renders dates and numbers in bubbles as blue links. The element `text` is unaffected.
