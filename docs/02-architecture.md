# Architecture

The core lab is a small, local pipeline. It turns synthetic events into reviewable alerts with dependency-free Node.js code. An optional Wazuh branch is documented separately; it is not required for the mini SIEM.

## Pipeline

```mermaid
flowchart LR
    A[Synthetic event simulator] --> B[Normalization]
    B --> C[JSON rule engine]
    C --> D[Threshold correlation]
    D --> E[In-memory alert store]
    E --> F[API / dashboard]

    G[Optional: Wazuh agent] -. lab logs .-> H[Optional: Wazuh manager/indexer]
    H -. optional path .-> I[Optional: Wazuh dashboard]
```

The Wazuh branch is shown as a separate option. The core repo does not depend on Wazuh services.

## Components

### Synthetic event simulator

`src/simulator.js` generates practice events on demand. They are intentionally fake and repeatable, so the same detections can be tested without real logs. The scenarios cover failed SSH logins, encoded PowerShell, service installation, web scanning, and DNS lookups.

### Normalization

`src/normalizer.js` converts source-specific records into a common event shape. Rules read fields such as `event.action`, `user.name`, `source_ip`, `process.command_line`, `service.path`, `http.status`, and `dns.question` without needing to parse raw logs themselves.

### JSON rule engine

`src/detection-engine.js` loads rules from `rules/` and evaluates normalized events against them. The rules are Sigma-inspired, with metadata, log source, detection logic, false-positive notes, and embedded tests. They are plain JSON, not full Sigma YAML.

### Threshold correlation

Some rules need more than one event. A threshold rule groups matching events by fields such as `source_ip` and `user.name`, counts them in a time window, and raises one alert when the count reaches the configured value. The engine keeps state only for the current process.

### Alert store

`src/alert-store.js` keeps events and alerts in memory. Each alert carries enough context for later review: rule ID, severity, time, group, evidence event IDs, and MITRE ATT&CK mapping. Restarting the server rebuilds the store from the simulator; there is no durable database.

### API and dashboard

`src/server.js` exposes:

- `GET /api/health` for a simple health check.
- `GET /api/alerts` for the current alert queue.
- `GET /api/events?limit=200` for normalized events.
- `POST /api/demo/run` to regenerate the synthetic dataset.

The dashboard in `public/` uses those endpoints to show the queue and supporting events. It is a triage practice view, not a case-management product.

## Data shape

A normalized event produced by this lab looks like this:

```json
{
  "id": "evt-0001",
  "timestamp": "2026-12-16T10:00:00.000Z",
  "source": "linux-auth",
  "tags": ["ssh", "brute-force"],
  "event": { "action": "login_failure", "outcome": "failure" },
  "user": { "name": "admin" },
  "source_ip": "10.42.0.9",
  "raw": "Dec 16 10:00:00 soc-lab sshd[1841]: Failed password for admin from 10.42.0.9 port 54321 ssh2"
}
```

An alert is a detection result, not a raw log:

```json
{
  "id": "soc-001-10-42-0-9-admin-5991384",
  "ruleId": "SOC-001",
  "title": "Linux SSH brute force",
  "severity": "high",
  "timestamp": "2026-12-16T10:04:00.000Z",
  "eventCount": 5,
  "group": "source_ip=10.42.0.9, user.name=admin",
  "summary": "5 matching events in 300 seconds (source_ip=10.42.0.9, user.name=admin).",
  "evidence": ["evt-0001", "evt-0002", "evt-0003", "evt-0004", "evt-0005"],
  "mitre": ["T1110.001"]
}
```

IDs that include a time bucket will vary with the simulated window. Treat these values as examples, not fixed output.

## Design limits

- **Local only:** The core pipeline is meant to run on one machine.
- **Synthetic data:** Events are generated for learning, not collected from real systems.
- **Simple rules:** JSON rules are readable and testable, but they are not a full Sigma implementation.
- **No production claims:** There is no high-availability storage, access control, retention policy, or ingestion scaling in the core mini SIEM.
