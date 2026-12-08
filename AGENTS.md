# e2e-agent-sim for agents

Letters platform: four apps on four origins. api (Hono + sqlite, async render worker), admin and portal (Vite + React), crm (fake OAuth third party).

| Task | Command |
|---|---|
| Install | `bun install` (then `cd e2e && npx playwright install chromium` once) |
| Boot all four apps | `bun run start` (TEST_MODE=1). Use `PORT_OFFSET=<n>` if ports 5100-5103 are taken; every URL follows it |
| Reset data | `bun run reset` |
| Typecheck | `bun run typecheck` |
| Run all e2e tests | `PORT_OFFSET=<n> bun run e2e` (stack must be running with the same offset) |

Logins: admin `admin@example.test` / `admin-pass-1`; portal `alice@example.test` / `alice-pass-1`, `bob@example.test` / `bob-pass-1`; crm `crm.user@example.test` / `crm-pass-1`. Test hooks: `POST /test/reset`, `POST /test/seed`, `?forceFail=1` on the admin URL.

Work on a branch, one PR per ticket, into `main`. The required check is `e2e / verdict`.

## e2e tests

Keep the e2e tests in `e2e/` up to date with your changes. CI runs the full e2e suite on every PR. An AI reviewer checks each PR and fails it when behaviour changed without tests; it may push test commits to your branch, and a healer may push fixes for broken tests. Both commit as `[e2e-bot]`: run `git pull --rebase` before you push again.
