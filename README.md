[![PulseBoard · Reliable workspace saves · 2 windows · 1 saved name](docs/cover.svg)](https://ethanchen7vm.github.io/resilient-workspace/)

# Recover a workspace save without losing a draft

**PulseBoard**　 /　 AI application repair　 /　 05 of 12　 ·　 Node.js · SQLite

**[Open simulation](https://ethanchen7vm.github.io/resilient-workspace/)** · [Visual walkthrough](https://ethanchen7vm.github.io/ethanchen7vm/resilient-workspace/) · [شرح بالعربية](https://ethanchen7vm.github.io/ethanchen7vm/ar/resilient-workspace/) · [Run tests](#verification)

A late response to an older search can replace newer results. A separate outage can discard a name someone is editing. PulseBoard exercises both failures in a workspace for an AI project list.

The hosted demo is a **browser simulation**. Run the project locally to exercise the **Node.js and SQLite service**. Each mode has a visible label and uses synthetic data.

![Edit · Atlas planning → Offline · Keep draft → Retry · Read it back](docs/sequence.svg)

## Try it

1. Search for `invoice` and quickly replace it with `support`. The invoice response waits 300 ms. **Support Ticket Triage** should remain the only result.
2. Enter `Atlas planning` as the workspace name, choose **Simulate outage**, then **Save changes**. Check the draft and the failure message.
3. Choose **Retry connection**, then save. Open the other-window link. The new window should read `Atlas planning`. To repeat an isolated error, use the save-failure checkbox.

<table>
<tr>
<td width="50%" valign="top"><a href="evidence/before.png"><img src="evidence/before.png" width="100%" alt="The outage removes unavailable results. The edit stays in the field beside a message that the draft was retained."></a><br><b>Interrupted save</b><br>The outage removes unavailable results. The edit stays in the field beside a message that the draft was retained.</td>
<td width="50%" valign="top"><a href="evidence/after.png"><img src="evidence/after.png" width="100%" alt="Saving confirms Atlas planning. A second window reads the same value in this browser."></a><br><b>Committed value</b><br>Saving confirms Atlas planning. A second window reads the same value in this browser.</td>
</tr>
</table>

[Compare these states in the interactive viewer](https://ethanchen7vm.github.io/ethanchen7vm/resilient-workspace/#frame-before) · [View all 7 screenshots](#screens)

## How it works

[web/app.js](web/app.js) increments a request sequence for each search and ignores stale replies. It updates the results list separately from the input. The save handler disables submission while awaiting the response and only updates the reset value after success.

[service.mjs](service.mjs) trims and validates names from 1 to 55 characters. The service test closes and reopens the database before checking the last write. The browser simulation stores the name in `localStorage` so a second tab on the same origin can read it.

### The key decision

The service returns a fresh database read after a valid write. The client keeps the unsaved name separate. A second browser window is useful here because a local success message could simply echo the draft.

```js
function run({ action = '', name, q = '' }) {
  if (action === 'save') {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 55)
      fail('Use 1 to 55 characters')
    write('UPDATE workspace SET name=? WHERE id=1', name.trim())
  } else if (action !== '') fail('Unknown action')
  return {
    name: get('SELECT name FROM workspace WHERE id=1').name,
    projects: projects.filter((x) => x.toLowerCase().includes(String(q).toLowerCase())),
  }
```

[Read this block in service.mjs](service.mjs#L17-L26) · [Follow the test](test.mjs)

## What can go wrong

| Condition | Reproduce | Expected result |
| --- | --- | --- |
| Stale response | Replace the delayed invoice search with support | The later query controls the results. |
| Lost connection | Save while disconnected and reconnect | The unsaved name remains available for retry. |
| Independent read | Retry, then open another window | The new name is visible. The database test also reopens the file. |
| Cancelled retry | Cancel a failed edit | The last committed value returns. |

## Screens

Three synthetic projects share a single workspace name. Use a sample value for the rename. Open any image at full size, or [follow the sequence with captions](https://ethanchen7vm.github.io/ethanchen7vm/resilient-workspace/#viewer).

[![PulseBoard at desktop and mobile widths](docs/preview.png)](https://ethanchen7vm.github.io/ethanchen7vm/resilient-workspace/#viewer)

[Original desktop view](evidence/overview.png)　 ·　 [Original mobile view](evidence/mobile.png)　 ·　 The search and workspace controls stack without changing the saved name.

<table>
<tr>
<td width="33%" valign="top"><a href="evidence/search.png"><img src="evidence/search.png" width="100%" alt="The reply for “invoice” arrives late. The only visible match remains Support Ticket Triage."></a><br><b>Latest request</b><br>The reply for “invoice” arrives late. The only visible match remains Support Ticket Triage.</td>
<td width="33%" valign="top"><a href="evidence/reconnected.png"><img src="evidence/reconnected.png" width="100%" alt="The project list returns after retry. The draft still needs an explicit save."></a><br><b>Reconnect</b><br>The project list returns after retry. The draft still needs an explicit save.</td>
<td width="33%" valign="top"><a href="evidence/failure.png"><img src="evidence/failure.png" width="100%" alt="An isolated save failure leaves “Unsaved draft” editable. Cancel restores Atlas planning."></a><br><b>A second edit</b><br>An isolated save failure leaves “Unsaved draft” editable. Cancel restores Atlas planning.</td>
</tr>
</table>

## Verification

Use Node.js 24 with npm. The [lockfile](package-lock.json) pins the dependency tree. Tests look for Chrome or Chromium, including an executable specified by `CHROME_PATH`. If needed, run `npx playwright-core install chromium` after installing dependencies.

```sh
git clone https://github.com/ethanchen7vm/resilient-workspace.git
cd resilient-workspace
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7105/). Stop the server with Ctrl+C. Tests run their own temporary server.

The [browser test](test.mjs) recorded **10 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 and Node.js v24.22.3 on Windows. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. The log gives the exact states covered.

- `npm run capture` refreshes the local browser evidence after a build and copies the listed images to the static output.
- `node test.mjs --online` exercises the hosted simulation only in a fresh browser context.

### Check the local service separately

Start with `npm start`. The service listens on loopback and uses `sample.sqlite` by default. Set `DEMO_DB` to a fresh path to isolate a session. Use `?preview=1` to try the browser model locally.

- [Browser model](web/preview.js) and [UI](web/app.js) drive the two modes.
- [Loopback server](serve.mjs) routes JSON requests to [the service](service.mjs).
- Run `node --test service.test.mjs` for the [database test](service.test.mjs). Reject blank and overlong names. Reopen the SQLite database and confirm the committed value. [Recorded TAP output](evidence/service.tap)
- `npm test` also repeats the browser exercise in both modes. The test databases are separate from the interactive session.

## Scope

The outage switch simulates a client-side interruption. Unsaved text lives in the current page. The service has a single sample workspace and no multi-writer conflict resolution. Search latency is deterministic. No model inference or external service is involved.

This is an independent VerisMetric example with synthetic data. Please use sample inputs.

---

**Keep exploring**　[Studio Vault · Recheck access on the next file request](https://ethanchen7vm.github.io/ethanchen7vm/tenant-file-access/)　 ·　 [Harbor · Return focus to the button that opened the dialog](https://ethanchen7vm.github.io/ethanchen7vm/accessible-dialog-focus/)

[All 12 case studies](https://ethanchen7vm.github.io/ethanchen7vm/)　 ·　 [Ethan on GitHub](https://github.com/ethanchen7vm)　 ·　 [Contact VerisMetric](mailto:ethan@verismetric.com)
