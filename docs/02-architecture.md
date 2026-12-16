# Architecture

This project is a small local pipeline. It reads logs from configured local sources, normalizes them, evaluates JSON rules, stores results as JSONL, and exposes a local API and dashboard.

## Pipeline

```mermaid
flowchart LR
    A[config/sources.json] --> B[Collector]
    B --> C[file-jsonl]
    B --> D[file-syslog]
    B --> E[windows-eventlog via wevtutil]
    C --> F[Normalizer]
    D --> F
    E --> F
    F --> G[JSON rule engine]
    G --> H[Alerts]
    F --> I[data/events.jsonl]
    H --> J[data/alerts.jsonl]
    I --> K[API / dashboard]
    J --> K
```

## Components

### Source configuration

`config/sources.json` defines which local logs to read. Each source uses one of these types:

- `file-jsonl` - reads local JSON or JSONL records.
- `file-syslog` - reads local syslog-style lines, such as `/var/log/auth.log`.
- `windows-eventlog` - reads Windows event logs using `wevtutil` through `execFile` (no shell). This can be used for real Windows Security, System, or Sysmon logs.

The Windows Security log may require administrator privileges.

### Collector

The collector reads from configured sources and passes records into the pipeline. It is designed for local, authorized logs. It does not collect from remote systems by default.

Collection can run in two ways:

- `npm start` starts the API and dashboard and also starts the collector when `AUTO_COLLECT` is not `0`.
- `npm run collect` runs one collection pass.

### Normalization

Normalization converts source-specific records into a common event shape. Rules can then check fields like action, user, source IP, process command line, service path, HTTP status, or DNS question without depending on one raw log format.

### Detection rules

Rules live in `rules/` as JSON files. The detection engine loads these rules and evaluates normalized events. Rules are readable and testable, but they are not a full Sigma implementation.

Current rules cover common lab scenarios such as repeated SSH failures, encoded PowerShell, suspicious service installs, web scan patterns, and known bad DNS queries.

### Persistence

Events and alerts are written as JSONL:

- `data/events.jsonl`
- `data/alerts.jsonl`

The `data/` directory is gitignored. This keeps local output out of version control and reduces the chance of committing sensitive logs.

### API and dashboard

The local server exposes:

- `GET /api/health`
- `GET /api/events`
- `GET /api/alerts`
- `GET /api/summary`
- `GET /api/sources`
- `POST /api/collect`

The dashboard at `http://localhost:3000` reads these endpoints and presents a simple review view.

## Data shape

A normalized event is a structured JSON record. The exact fields depend on the source and rule needs, but the shape is meant to be consistent enough for rule matching and triage. Example:

```json
{
  "id": "evt-0001",
  "timestamp": "2026-12-16T10:00:00.000Z",
  "source": "linux-auth",
  "event": { "action": "login_failure", "outcome": "failure" },
  "user": { "name": "admin" },
  "source_ip": "10.42.0.9",
  "raw": "Dec 16 10:00:00 host sshd[1841]: Failed password for admin from 10.42.0.9 port 54321 ssh2"
}
```

An alert is a detection result that points back to the evidence:

```json
{
  "id": "soc-001-10-42-0-9-admin-5991384",
  "ruleId": "SOC-001",
  "title": "Linux SSH brute force",
  "severity": "high",
  "timestamp": "2026-12-16T10:04:00.000Z",
  "eventCount": 5,
  "group": "source_ip=10.42.0.9, user.name=admin",
  "evidence": ["evt-0001", "evt-0002", "evt-0003", "evt-0004", "evt-0005"],
  "mitre": ["T1110.001"]
}
```

IDs and timestamps depend on the collected data.

## Design limits

- **Local only by default:** Sources are local files or local Windows event logs.
- **Readable, not scaled:** JSONL files and a small Node.js server are easy to inspect, but they are not a production data store.
- **Simple detection:** JSON rules are useful for learning and small checks, not full detection engineering coverage.
- **No privileged bypass:** Some Windows logs require administrator privileges; the collector does not work around that.
- **No production claims:** There is no built-in authentication, RBAC, retention policy, or high-availability setup.
