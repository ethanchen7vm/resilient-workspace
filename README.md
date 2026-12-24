# PulseBoard · Reliable workspace saves

**AI application repair　/　05**　 ·　 Node.js · SQLite

[Open browser simulation](https://ethanchen7vm.github.io/resilient-workspace/) · [Verification](#verification)

## Recover a workspace save without losing a draft

A late response to an older search can replace newer results. A separate outage can discard a name someone is editing. PulseBoard exercises both failures in a workspace for an AI project list.

The public page simulates the failure and recovery in your browser with sample data. The local build runs a Node service with SQLite. Use the mode label at the top of the page to distinguish them.

## Try it

1. Search for `invoice` and quickly replace it with `support`. The invoice response waits 300 ms. **Support Ticket Triage** should remain the only result.
2. Enter `Atlas planning` as the workspace name, choose **Simulate outage**, then **Save changes**. Check the draft and the failure message.
3. Choose **Retry connection**, then save. Open the other-window link. The new window should read `Atlas planning`. To repeat an isolated error, use the save-failure checkbox.

| An interrupted save with the draft still present | The workspace name after a successful retry |
| --- | --- |
| ![An interrupted save with the draft still present](evidence/before.png) | ![The workspace name after a successful retry](evidence/after.png) |

[Full preview](evidence/overview.png) · [Mobile capture](evidence/mobile.png)

## How it works

[web/app.js](web/app.js) increments a request sequence for each search and ignores stale replies. It updates the results list separately from the input. The save handler disables submission while awaiting the response and only updates the reset value after success.

[service.mjs](service.mjs) trims and validates names from 1 to 55 characters. The service test closes and reopens the database before checking the last write. The browser simulation stores the name in `localStorage` so a second tab on the same origin can read it.

## Verification

Use Node.js 24 with npm. The tests use an installed Chrome or Chromium browser, or an executable selected by `CHROME_PATH`. With no suitable system browser, run `npx playwright-core install chromium` after installing dependencies. The lockfile pins the dependency tree.

```sh
git clone https://github.com/ethanchen7vm/resilient-workspace.git
cd resilient-workspace
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7105/) after starting the server. Stop it with Ctrl+C. The test suite launches a separate temporary server automatically.

The [browser test](test.mjs) records **8 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 on Windows and Node.js v24.22.3. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. See the log for the exact states checked at each size.

- `node test.mjs --capture` refreshes the local browser evidence after a build.
- `node test.mjs --online` exercises the hosted simulation only in a fresh browser context.

### Local service

Start from the URL printed by `npm start`. The local server listens on loopback. The default database is `sample.sqlite` in this directory. Set `DEMO_DB` to a fresh file path before starting to get a separate session. For the same browser-only mode as the public demo, append `?preview=1`. Use synthetic data in both modes.

- [Browser model](web/preview.js) and [client](web/app.js) implement the interactive scenario.
- [Loopback server](serve.mjs) routes same-origin JSON requests to [the service](service.mjs). [Recorded service test](evidence/service.tap) includes the result from a fresh run.
- `node --test service.test.mjs` runs [the isolated database test](service.test.mjs). Reject blank and overlong names. Reopen the SQLite database and confirm the committed value.
- `npm test` runs that service test and repeats the interaction against both modes. Temporary databases are separate from the interactive session.

## Scope

The outage switch simulates a client-side interruption. Unsaved text lives in the current page. The service has a single sample workspace and no multi-writer conflict resolution. Search latency is deterministic. No model inference or external service is involved.

An independent [VerisMetric](https://verismetric.com/) engineering example with synthetic data. [Browse all twelve projects](https://github.com/ethanchen7vm).
