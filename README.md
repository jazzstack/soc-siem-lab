# Mini SOC log collector

This project is a small, local SOC-style log collector and alerting lab. It reads logs you already have on a machine you own or are authorized to review, normalizes them, runs simple JSON detection rules, and shows the results in a local dashboard.

The default path is real local log ingestion. The optional demo command is only a synthetic smoke test for checking that the pipeline still works; it is not the normal way to use the project.

## What this project does

- Reads local log sources defined in `config/sources.json`.
- Supports three source types: `file-jsonl`, `file-syslog`, and `windows-eventlog`.
- Normalizes collected records into a common event shape.
- Matches events against readable JSON rules in `rules/`.
- Writes collected events and alerts as JSONL under `data/events.jsonl` and `data/alerts.jsonl`.
- Serves a small dashboard and JSON API for review.
- Includes rule validation and automated tests.

## What this project does not do

- It is not a production SIEM, log management platform, or endpoint agent.
- It does not collect from remote systems by default.
- It does not provide retention management, access control, tamper-proof storage, or alert routing.
- It does not guarantee detection coverage.
- It does not include exploitation, response automation, or offensive tooling.

## Requirements

- Node.js 18 or newer.
- No dependency install step.

## Configuration

- `PORT` changes the dashboard port (default `3000`).
- `AUTO_COLLECT=0` skips the startup collection pass; `npm start` still serves saved data.
- `SOC_SOURCES_PATH` overrides the source config path.
- `SOC_DATA_DIR` overrides the data directory.

## Quick start

1. Review and edit `config/sources.json` for the local logs you want to collect.
2. Start the app:

```bash
npm start
```

3. Open `http://localhost:3000`.

`npm start` starts the API and dashboard. It also starts the collector when `AUTO_COLLECT` is not `0`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the API + dashboard and run the collector automatically when `AUTO_COLLECT` is not `0`. |
| `npm run collect` | Run one collection pass and exit. |
| `npm run demo` | Optional synthetic smoke test. Not the default workflow. |
| `npm test` | Run automated tests. |
| `npm run validate:rules` | Check rule structure and rule self-tests. |

## Log sources

Sources are configured in `config/sources.json`. Each source has a `type` and source-specific settings. Common fields include `id`, `type`, `enabled`, `source`, `tags`, and `note`. Windows sources also use `channel`, `query`, and `maxEvents`.

| Type | What it reads | Notes |
| --- | --- | --- |
| `file-jsonl` | Local JSON or JSONL records from a file | Useful for exported logs or app logs that already emit JSON. |
| `file-syslog` | Local syslog-style lines from a file | Can parse real lines such as `/var/log/auth.log`. |
| `windows-eventlog` | Windows event logs through `wevtutil` | Uses `execFile` (no shell). Common channels include Security, System, and Sysmon. Reading the Windows Security log may require administrator privileges. |

Collect only local logs you own or are explicitly authorized to review.

## Data output

Collected and normalized data is persisted as JSONL:

- `data/events.jsonl`
- `data/alerts.jsonl`
- `data/collector-state.json` (read offsets and recent IDs used for incremental collection)

The `data/` directory is gitignored. Keep sensitive logs out of git and redact secrets before sharing samples, screenshots, or issue reports.

## API

The local server exposes:

- `GET /api/health` - service status.
- `GET /api/events` - collected/normalized events.
- `GET /api/alerts` - alerts raised by rules.
- `GET /api/summary` - summary counts.
- `GET /api/sources` - configured source status.
- `POST /api/collect` - trigger a collection pass.
- `POST /api/demo/run` - optional synthetic smoke test that does not persist results.

## Dashboard

The dashboard is available at `http://localhost:3000`. It is a simple local view for checking source status, recent events, and alerts. It is not a case management system.

## Rules

Detection rules live in `rules/` as JSON files. They are small, readable checks over normalized events. Some rules match a single event; others use threshold-style correlation.

See [Detection coverage](docs/08-detection-coverage.md) for the current rule set.

## Documentation

- [SOC basics](docs/01-soc-basics.md)
- [Architecture](docs/02-architecture.md)
- [Runbook](docs/03-runbook.md)
- [Incident template](docs/04-incident-template.md)
- [Roadmap](docs/05-roadmap.md)
- [Optional Wazuh notes](docs/06-wazuh-optional.md)
- [Research and references](docs/07-research.md)
- [Detection coverage](docs/08-detection-coverage.md)

## Safety

- Use only local systems and logs you are authorized to access.
- No exploitation and no collection from remote systems by default.
- Do not commit raw logs, `data/` output, or secrets.
- Redact usernames, hostnames, IPs, tokens, and other sensitive values before sharing.
- Treat alerts as leads. Verify the underlying events before calling something an incident.

## Optional Wazuh content

The `deploy/wazuh/` directory contains optional Wazuh deployment material for a separate, more full-featured SIEM setup. It is not running as part of this project and is not required for the local collector.

## License

MIT. See `LICENSE`.
