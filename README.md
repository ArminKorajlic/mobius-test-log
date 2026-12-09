# Test Log

A small Möbius app for test runs, for example after a server or database change.

- Shows which launcher this Möbius is linked to (production or staging), read from its own `/api/health`.
- Log each test step with a result: pass, fail or note. Entries are kept in the app's own storage.
- Copy the whole run as plain text to share it.

MIT licence.
