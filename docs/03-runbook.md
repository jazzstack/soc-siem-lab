# Analyst runbook

This runbook is a practical flow for using the local collector safely. It is for authorized local logs on a system you control.

## Before you start

- Confirm you are allowed to read the logs you configure.
- Keep the scope local. Do not point this project at remote systems by default.
- Review `config/sources.json` before collecting.
- Keep sensitive logs out of git. `data/` is gitignored, but be careful with copied samples and screenshots.

## Step 1: Configure sources

Edit `config/sources.json` and enable only the sources you need.

Examples of source types:

- `file-jsonl` for local JSON/JSONL logs.
- `file-syslog` for local syslog-style files such as `/var/log/auth.log`.
- `windows-eventlog` for local Windows Security, System, or Sysmon logs.

Notes:

- `windows-eventlog` uses `wevtutil` through `execFile` (no shell).
- Reading the Windows Security log may require administrator privileges.
- If a source is not available on your system, disable it or point it to a local file you own.

## Step 2: Start the app

From the project root:

```bash
npm start
```

Expected result:

- The API and dashboard start on `http://localhost:3000` (unless `PORT` is set).
- The collector also starts when `AUTO_COLLECT` is not `0`.

If you only want one collection pass without the server, use:

```bash
npm run collect
```

## Step 3: Optional smoke test

If you need to confirm the pipeline works without real logs, run:

```bash
npm run demo
```

This is an optional synthetic smoke test. It is not the default workflow and does not replace collecting real local logs.

## Step 4: Check health and source status

Use the API or dashboard to confirm the collector is working.

Useful endpoints:

- `GET /api/health`
- `GET /api/sources`
- `GET /api/summary`

Expected observations:

- Health reports the service is up.
- Source status shows which configured sources were read or skipped.
- Summary counts change after collection.

## Step 5: Trigger collection when needed

If you want to run collection on demand while the server is running:

```bash
curl -X POST http://localhost:3000/api/collect
```

You can also use any local HTTP client. The endpoint is `POST /api/collect`.

## Step 6: Review alerts

Open `http://localhost:3000` and review the alert list.

For each alert, record:

- Rule ID and title.
- Severity.
- Time.
- Group or affected entity.
- Evidence event IDs.

Then inspect the supporting events through the dashboard or `GET /api/events`.

## Step 7: Verify before deciding

Do not trust an alert title by itself. Check the underlying events.

Questions to answer:

- Do the event timestamps and fields support the alert?
- Is the activity expected for this system?
- Is there missing context (for example, no source host, incomplete log, or missing parent process)?
- Could this be a test, admin action, or broken client?

Use a simple verdict:

| Verdict | When to use it |
| --- | --- |
| True positive | The alert correctly identified suspicious or unwanted activity. |
| False positive | The alert fired on expected or harmless activity. |
| Needs context | The signal is real but you cannot decide yet. |

## Step 8: Write a case note

Use [Incident template](04-incident-template.md).

Include:

- What was detected.
- Which local source it came from.
- The exact event evidence.
- Your verdict and confidence.
- Any follow-up action or rule tuning.

Do not paste secrets or sensitive raw logs into shared notes. Redact as needed.

## Step 9: Tune and validate

If you change a rule or source configuration:

```bash
npm run validate:rules
npm test
```

If you changed collection behavior, also run a fresh collection pass:

```bash
npm run collect
```

## Troubleshooting

- **No events collected:** Check file paths in `config/sources.json`, file permissions, and source type.
- **Windows event log errors:** Confirm the channel name exists and run with sufficient privileges for Security logs.
- **No alerts:** That can be normal. Confirm events were collected and rules match the normalized fields.
- **Unexpected alerts:** Review the rule, the normalized event fields, and the raw source record. Adjust carefully and re-test.
- **Sensitive data concerns:** Stop collection, remove local `data/` output if needed, and redact before sharing.

## Closeout

A good run ends with:

- A short case note.
- A clear verdict.
- One next step: fix a source, tune a rule, or document a gap.
