### Webhook failure

**poteto-mode's Bug fix playbook for "the bot does not answer", signature errors, timeouts and duplicates.** Read `../../poteto-mode/playbooks/bug-fix.md` and keep its rules (reproduce yourself, binary-search with runtime evidence, smallest fix the evidence justifies). Copy these steps into the todolist tool first.

1. **Reproduce on the real path.** verify-bot Launch, then Doctor. Doctor's rows already split the path: server owns the port, local health, tunnel health, webhook URL = this run's tunnel and active. Then send the failing input on the phone and read `.verify-bot/server.log` and the event log.
2. **Locate the break** with the table, one row at a time, each confirmed by a log line or a request you sent:

   | Symptom | Check first |
   |---|---|
   | No event logged at all | "Use webhook" off; webhook URL is an old tunnel (quick tunnels change on restart); wrong channel's token; the test account blocked the bot |
   | 401 / signature failure | body parsed before the check; secret from another channel; a proxy rewriting the body. `references/hookdeck-line-webhooks/references/verification.md` has the algorithm, a test vector and common failures |
   | Console Verify or webhook test fails | handler rejects an empty `events` array; slow work before the 200; server not listening |
   | Event logged, no reply on screen | log `error`: `Invalid reply token` (used twice, too late, or a fake webhook where that is expected), quota exceeded on a push, invalid message object (validate it) |
   | Same action twice | redelivery on without dedupe: same `webhookEventId`, `isRedelivery: true` (**principle-line-dedupe-webhook-events**) |

3. **Failing test first** (Bug fix step 5): a signed fake-webhook or unit test that reproduces the cause, then the fix at the first place it went wrong (**principle-fix-root-causes**).
4. **Prove it on the device.** Rerun verify-bot for the affected feature and one other feature. A passing fake webhook alone is not the proof (**principle-line-prove-it-on-the-device**).
5. **Clean up.** verify-bot Cleanup. If you turned on console settings to debug (redelivery, error statistics), say which ones are still on.

**Reply:** the symptom, the row that matched and the evidence for it, the root cause, the fix, the failing-then-passing test output, and the device evidence dir.
