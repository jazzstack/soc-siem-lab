# Detection coverage

This document describes the current JSON rules and the local log types they are meant to support. Coverage is intentionally small and readable. It is not a promise that every related attack will be detected.

## Current rules

| Rule | What it looks for | Typical local source |
| --- | --- | --- |
| `SOC-001` | Repeated SSH login failures from the same source and user within a time window. | `file-syslog` reading auth logs such as `/var/log/auth.log`, or JSONL records with equivalent fields. |
| `SOC-002` | PowerShell command lines containing encoded-command indicators such as `-enc` or Base64 decoding calls. | `windows-eventlog` Sysmon process events, or `file-jsonl` records with the same normalized fields. |
| `SOC-003` | Service installation where the service binary path is in a temporary directory. | `windows-eventlog` System/Sysmon events, or JSONL records with service-install fields. |
| `SOC-004` | Burst of HTTP error responses from one source IP. | `file-jsonl` web access logs or `file-syslog` web logs that normalize to HTTP fields. |
| `SOC-005` | DNS queries for lab indicator domains listed in the rule. | `file-jsonl` DNS logs or other local JSONL records that normalize to DNS fields. |

## Validation

Run rule validation and tests after any rule change:

```bash
npm run validate:rules
npm test
```

Rule validation checks structure and embedded self-tests. Tests cover core code behavior.

## Known limits

- Rules only see data that is configured and collected.
- Normalization must produce the fields the rule expects.
- Indicator-based rules such as `SOC-005` only cover the values listed in the rule.
- Windows Security and some Sysmon data may require administrator privileges and correct log configuration.
- JSONL persistence is for local review, not long-term production retention.
- Alerts are leads. Verify events before calling something an incident.

## Adding coverage

When adding a rule:

1. Start with a local log source you can actually read.
2. Confirm the normalized fields available for that source.
3. Write a simple rule with clear false-positive notes.
4. Add positive and negative self-tests.
5. Validate rules and run tests.
6. Update the runbook or this document only if the analyst workflow changes.

Keep collection local and authorized. Redact sensitive values before sharing rule examples or test data.
