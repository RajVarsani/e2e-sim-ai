# e2e-agent-sim

Letters platform (api, admin, portal, crm on `*.localhost`) with a Playwright e2e suite in `e2e/`, and the CI pipeline that keeps that suite healthy (arm: ai). Agent instructions: [AGENTS.md](AGENTS.md). Scenarios: [SCENARIOS.md](SCENARIOS.md).

| Topic | How it works |
|---|---|
| Run locally | `bun install`, `cd e2e && npx playwright install chromium`, `PORT_OFFSET=<n> bun run start` (TEST_MODE=1), `PORT_OFFSET=<n> bun run e2e`. Logins: admin `admin@example.test`/`admin-pass-1`, portal `alice@`/`alice-pass-1`, `bob@`/`bob-pass-1`, crm `crm.user@example.test`/`crm-pass-1` |
| ai | Full suite + AI reviewer (required verdict; may push tests) + AI healer on failure. No deterministic gates. Cost: full-suite CI + one reviewer run per PR push (stack booted) + healer on red |
| Error guard | `e2e/fixtures.ts`: every test fails on a visible `role=alert`/`alertdialog`, a native dialog or an uncaught page error, unless the spec declares it in `test.use({ expectedErrors: [...] })`. Applies to contexts the test opens too |
| AI jobs | `anthropics/claude-code-action@v1`, Sonnet 5.5, secret `ANTHROPIC_API_KEY`. Healer and reviewer edits are applied by `tools/ci/bot-push.sh` only if they touch `e2e/tests`/`e2e/specs` only, pass the integrity gate with no label override and pass when re-run; then pushed as `[e2e-bot]`; the pull_request run GitHub holds for a bot push is approved (else `e2e.yml` is dispatched). Runs on `[e2e-bot]` commits never heal or push again. Cost per run lands in each job summary and the `e2e-review`/`e2e-heal`/`e2e-generate` artifacts |
| Main | `e2e-main.yml`: full suite with coverage on every push to `main`, nightly, and on demand (`repeat` input for flake measurement). A red run there is a main-branch red incident |
| Playwright agents | `.claude/agents/playwright-test-{planner,generator,healer}.md` with the test MCP server in `.mcp.json`. The healer is told never to weaken tests |
