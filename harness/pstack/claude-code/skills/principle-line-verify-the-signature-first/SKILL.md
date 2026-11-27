---
name: principle-line-verify-the-signature-first
description: "Apply when writing or changing a LINE webhook handler. Verify x-line-signature over the raw request body before parsing or acting on anything."
disable-model-invocation: true
---

# Verify the Signature First

The first thing a webhook handler does is check `x-line-signature`: base64 HMAC-SHA256 of the **raw body bytes**, keyed on the channel secret. Parse, log and reply only after it passes; a failed check answers 401 and does nothing else. Middleware that parses JSON before the check breaks it, because re-serialized JSON is not the bytes LINE signed.

The console's Verify button and verify-bot's Launch send a signed request with an empty `events` array. It must pass the same check and get 200.
