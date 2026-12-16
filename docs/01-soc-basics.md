# SOC basics

This project is a small local lab for practicing the basic SOC loop: collect logs, normalize them, detect suspicious patterns, and write down what you found. It is meant to be readable and safe to run on a machine you control.

## SOC and SIEM in plain language

- **SOC (security operations center):** The people and routine for watching security signals and responding to them. A SOC can be one person with a checklist.
- **SIEM (security information and event management):** Software that collects logs, puts them into a common shape, and helps surface patterns worth reviewing.
- **Log collector:** A component that reads logs from a source. In this project, the collector reads local files or local Windows event logs.

A useful way to think about this repo: it is a small local collector plus simple detections. It teaches the workflow, but it is not a production SIEM.

## The analyst loop

This project follows a simple version of the analyst loop:

1. **Collect:** Read local logs from sources configured in `config/sources.json`.
2. **Normalize:** Convert different log formats into a common event shape.
3. **Detect:** Run JSON rules over normalized events.
4. **Alert:** Save matches as alerts with the supporting evidence.
5. **Triage:** Review the alert and the underlying events before making a call.
6. **Record and tune:** Write a short incident note and adjust rules when they are noisy or unclear.

## Key terms

| Term | Meaning | Example in this project |
| --- | --- | --- |
| Event | A single recorded observation. | A failed SSH login parsed from a syslog line. |
| Alert | A rule match that deserves review. | Repeated failed logins from the same source and user. |
| Normalization | Mapping source-specific fields into common fields. | A syslog line becomes an event with `event.action` and `source_ip`. |
| Triage | The first review pass to decide what matters. | Checking whether a failed-login burst came from your own test or an unknown source. |
| False positive | An alert that fired but the activity was expected or harmless. | A lab test that intentionally triggers a rule. |
| True positive | An alert that correctly identified suspicious or unwanted activity. | A real brute-force pattern in logs you are authorized to review. |
| MITRE ATT&CK | A public catalog of attacker techniques used as shared labels. | Mapping repeated login failures to `T1110.001 Password Guessing`. |
| JSONL | JSON Lines, one JSON object per line. | `data/events.jsonl` and `data/alerts.jsonl`. |

## Examples relevant to this lab

### Failed logins

A single failed login can be normal. Many failures for the same user and source in a short window is more interesting. A local syslog file such as `/var/log/auth.log` can contain this kind of evidence.

### Suspicious PowerShell

PowerShell can be used for normal administration, but encoded command lines are worth review. On Windows, Sysmon or related Windows event logs can provide process command-line data when those logs are enabled and accessible.

### Suspicious service installation

Unexpected service installs can be used for persistence. Windows System or Sysmon logs may record service-related events depending on the system configuration.

### Web scanning noise

A burst of 404 or 403 responses from one source can indicate probing. If you collect web access logs as JSONL or syslog-style records, rules can look for that pattern.

## What good looks like

Good SOC work is calm and evidence-based:

- Start with the alert, then read the underlying events.
- Prefer facts over guesses.
- Say when context is missing.
- Keep notes short and specific.
- Tune rules carefully and test them after changes.

This repo is for building those habits with local, authorized logs.
