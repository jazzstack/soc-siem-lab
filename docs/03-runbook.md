# Analyst runbook

This runbook walks through a basic alert-triage exercise using the mini SIEM. It is a practice flow, not an incident-response policy.

## Before you start

- Run the lab on an isolated machine or VM.
- Use only synthetic data generated for this project.
- Keep a notes file open. The [incident template](04-incident-template.md) is a good starting point.

## Step 1: Start the lab

From the repo root:

```bash
npm start
```

Expected observations:

- The terminal prints `Mini SOC lab running at http://localhost:3000`.
- It also shows how many events were loaded and how many alerts were raised.
- No real log sources are contacted.

If the port is already in use, stop the other process or set the `PORT` environment variable before starting the server.

## Step 2: Generate demo data

The server loads demo data at startup. To see the same result in the terminal, run this in a second terminal:

```bash
npm run demo
```

Expected observations:

- Five alerts are printed with rule IDs, severity, timestamps, and evidence IDs.
- The command is read-only with respect to the running server; it does not change the dashboard data.

To regenerate data inside the running dashboard, click **Run demo data** in the page header instead.

## Step 3: Open the dashboard

Open <http://localhost:3000> in a browser.

Expected observations:

- The summary cards show event, alert, high-severity, and rule counts.
- The alert queue shows title, severity, rule ID, group, and evidence for each alert.
- The normalized events table shows the parsed fields behind those alerts.

There is no separate alert detail page. Read the alert row together with the event table below it.

## Step 4: Pick one alert

Start with `SOC-001`, the Linux SSH brute-force alert.

Record:

- Alert ID and title.
- Rule ID and severity.
- Alert time and group.
- Affected user and source IP from the group field.

## Step 5: Verify the underlying events

Do not trust the alert title alone. Find the evidence IDs from the alert row in the event table.

Questions to answer:

- How many failed login events are listed as evidence?
- Are they for the same user and source IP?
- Did a successful login follow the failures?
- Is the activity part of the scenario you generated?

Expected observations:

- The evidence IDs exist in the event table.
- Their action is `login_failure`.
- Their user and source IP match the alert group.
- A separate `login_success` event appears shortly after the failures.

## Step 6: Decide true positive or false positive

Use a simple verdict:

| Verdict | When to use it | Example |
| --- | --- | --- |
| True positive | The rule correctly identified the intended suspicious pattern. | Five failed logins cross the threshold in the demo scenario. |
| False positive | The rule fired on expected or harmless activity. | A test account intentionally generated failures during setup. |
| Needs context | The signal is real but the meaning is unclear. | One encoded PowerShell event with no surrounding activity. |

Write down the reason for the verdict. "Looks bad" is not enough; "5 failed logins for `admin` from `10.42.0.9` within 300 seconds" is.

## Step 7: Write a case note

Use [docs/04-incident-template.md](04-incident-template.md) and fill in:

- Summary of what was detected.
- Scope: user, source IP, and log source.
- Timeline of key events.
- Evidence: alert ID and event IDs.
- Verdict and next action.

Keep the note factual. If you did not observe something, mark it as unknown.

## Step 8: Tune the rule

If the alert was noisy or missed context, adjust the rule carefully.

Examples:

- Raise the failed-login threshold if normal lab demos trigger too easily.
- Narrow the encoded PowerShell rule to ignore a known-safe test command.
- Add a better description or false-positive note so triage is faster.

When changing a rule, also update its embedded `tests` with the expected result. Then run:

```bash
npm run validate:rules
npm test
```

Expected observations:

- Rule validation passes, including positive and negative self-tests.
- Tests still pass.
- Re-running the demo produces the intended alert behavior.

## Closeout

A good practice run ends with three artifacts:

- A short case note.
- A clear verdict.
- One small improvement: rule tuning, a better note, or a backlog item.
