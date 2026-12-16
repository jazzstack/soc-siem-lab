# Mini SOC / SIEM lab

A security operations center (SOC) is the team and process that watches for suspicious activity and responds to it. A SIEM (security information and event management) system is the tool that collects logs, normalizes them, and helps analysts spot patterns. This repository is a small, safe lab for practicing that workflow on a laptop.

The core project is a dependency-free Node.js mini SIEM. It uses synthetic events only: no real targets, no exploitation, and no traffic outside the lab. There is also an [optional Wazuh path](docs/06-wazuh-optional.md) for moving toward a production-shaped SIEM later.

## What this repo does

- Generates repeatable synthetic security events.
- Normalizes Linux, Windows, web, and DNS records into a common event shape.
- Evaluates readable JSON detection rules, including threshold correlation.
- Creates alerts with the events that caused them.
- Serves a dashboard and API for triage practice.
- Ships with rule self-tests, unit tests, and CI.
- Documents the analyst workflow and an incident note template.

## What this repo does not do

- It is not a production SIEM, log collector, or monitoring product.
- It does not collect real endpoint, network, or cloud telemetry.
- It does not provide real-time protection, response automation, or guaranteed detection coverage.
- It does not include malware, attack tooling, or instructions for targeting real systems.

## Features

| Feature | What it is for |
| --- | --- |
| Synthetic event simulator | Produces repeatable practice data such as failed logins and suspicious process activity. |
| Normalization | Maps raw events into common fields so rules do not depend on one source format. |
| JSON detection rules | Stores readable, Sigma-inspired rule logic in JSON for easy review and tuning. |
| Threshold correlation | Detects patterns that only matter after repeated activity, such as multiple failed logins. |
| Alerts with evidence | Records why a rule matched and which events were involved. |
| Dashboard and API | Gives a simple place to review alerts and inspect supporting events. |
| Tests and CI | Checks rule structure, rule behavior, and core code before changes are merged. |
| Optional Wazuh notes | Explains when to move from the mini SIEM to a full platform. |

## Quick start

Prerequisite: Node.js 18 or newer. There are no npm dependencies to install.

```bash
npm start
```

Open <http://localhost:3000>. The server loads the demo data once at startup. Set the `PORT` environment variable to use a different port.

```bash
npm run demo
```

Prints the generated alerts and recent normalized events to the terminal. This command does not change the data in a running server; use the **Run demo data** button in the dashboard to regenerate it there.

```bash
npm test
```

Runs the automated tests.

```bash
npm run validate:rules
```

Checks rule structure and runs each rule's embedded positive and negative self-tests.

## Example alerts

The demo data produces five practice alerts:

| Rule | Scenario |
| --- | --- |
| `SOC-001` | Repeated failed SSH logins from one source and user |
| `SOC-002` | Encoded PowerShell command line |
| `SOC-003` | Service installed from a temporary path |
| `SOC-004` | Burst of HTTP error responses from one source |
| `SOC-005` | DNS query for a known lab indicator domain |

## Repo layout

| Path | Purpose |
| --- | --- |
| `README.md` | Project overview and entry point. |
| `docs/01-soc-basics.md` | Beginner SOC/SIEM concepts and key terms. |
| `docs/02-architecture.md` | Pipeline diagram, component notes, and data shapes. |
| `docs/03-runbook.md` | Analyst practice runbook. |
| `docs/04-incident-template.md` | Reusable incident note template. |
| `docs/05-roadmap.md` | Current scope and future ideas. |
| `docs/06-wazuh-optional.md` | Optional Wazuh path and sample rule. |
| `docs/07-research.md` | External references for further reading. |
| `rules/` | JSON detection rules with embedded self-tests. |
| `src/` | Simulator, normalization, detection engine, alert store, and HTTP server. |
| `public/` | Dashboard HTML, CSS, and client-side JavaScript. |
| `tests/` | Automated tests. |
| `.github/workflows/ci.yml` | CI workflow. |

## Safety and ethics

- Use only synthetic events and lab-owned systems.
- Do not point simulators, rules, or tools at real networks, accounts, or production logs without permission and a clear scope.
- Do not add exploit code, malware samples, or instructions for unauthorized access.
- Treat alerts as practice signals. Verify evidence before calling something an incident.
- Keep the lab isolated when experimenting with external platforms such as Wazuh.

## Documentation

- [SOC basics](docs/01-soc-basics.md)
- [Architecture](docs/02-architecture.md)
- [Analyst runbook](docs/03-runbook.md)
- [Incident template](docs/04-incident-template.md)
- [Roadmap](docs/05-roadmap.md)
- [Optional Wazuh path](docs/06-wazuh-optional.md)
- [Research and further reading](docs/07-research.md)
