---
name: principle-line-check-the-reference
description: "Apply before writing code or claims that depend on a LINE API detail: endpoints, message object fields, size limits, action types, webhook payloads, quotas. Look it up in line-mode's references or the installed SDK, not memory."
disable-model-invocation: true
---

# Check the Reference

LINE's API changes and remembered details drift: field names, size limits, which actions a message type allows. Before using one, read it in `line-mode/references/` (index in line-mode's SKILL.md) or in the installed `@line/bot-sdk` types, and cite the file you read. When the two disagree, the installed SDK is what the code runs against; note the difference.

If neither covers it, say the detail is unverified and prove it on the device or with the API's validate endpoint before relying on it.
