# NIP-98 HTTP Auth Middleware (Standalone)

This script implements a minimal NIP-98 authentication middleware using Node.js and TypeScript.

## What it does

- Accepts HTTP requests
- Reads the `Authorization` header (`Nostr <base64-event>`)
- Decodes the Nostr event
- Verifies the Schnorr signature using `nostr-tools`
- Validates the event against the HTTP request:
  - Checks request URL
  - Checks HTTP method
  - Ensures timestamp is recent (anti-replay)

Returns:
- `200 OK` → if valid
- `401 Unauthorized` → if invalid

---

## How it works

1. Client sends a signed Nostr event (kind `27235`) in the Authorization header.
2. The server:
   - Decodes the base64 event
   - Verifies the signature
   - Matches event tags (`u`, `method`) with request
3. If everything matches → request is accepted.

---

## Setup

```bash
npm install
```
---

## Run the server

`npx ts-node index.ts`

---

## Test the Middlware

`npx ts-node test-client.ts`




