# Incident report template

Use this template to record what an alert showed, what you verified, and what you decided. Keep it short and factual. If something is unknown, write `unknown`.

## Summary

- **Case ID:**
- **Date opened:**
- **Analyst:**
- **Status:** Open / Monitoring / Closed
- **Alert title:**
- **Rule ID:**
- **Severity:**
- **One-line summary:** (What happened, on which system/log source, and why it matters.)

## Scope

- **Affected host(s):**
- **Affected user(s):**
- **Source / log type:** (file-jsonl, file-syslog, windows-eventlog)
- **Source path or channel:**
- **Time window:**
- **Related alert IDs:**
- **Systems out of scope:** (What you did not review.)

## Timeline

Use a consistent timezone (UTC recommended).

| Time | Event | Source / evidence |
| --- | --- | --- |
|  | First relevant event observed |  |
|  | Alert raised |  |
|  | Review started |  |
|  | Decision or action |  |
|  | Case closed / handed off |  |

## Evidence

List the exact evidence you reviewed.

- **Event IDs:**
- **Alert evidence IDs:**
- **Relevant fields:** (user, source IP, command line, service path, HTTP status, DNS question, etc.)
- **Raw log reference:** (file path/channel and timestamp; redact sensitive values)
- **Data files:** (`data/events.jsonl`, `data/alerts.jsonl` if relevant)
- **Evidence quality:** Complete / Partial / Missing context

Do not paste secrets, full tokens, or unnecessary sensitive raw logs into shared notes.

## ATT&CK mapping

Map only when the evidence supports it.

| Technique ID | Name | Why it fits | Confidence |
| --- | --- | --- | --- |
| T1110.001 | Password Guessing (example) | Repeated failed authentication attempts in a short window | Low / Medium / High |

## Verdict

- **Verdict:** True positive / False positive / Benign true positive / Needs context
- **Confidence:** Low / Medium / High
- **Reasoning:** (Cite event IDs and fields. Explain what is still unknown.)

## Actions

- **Containment / response:** (For this local lab, usually none. If real systems are involved, follow your organization's process.)
- **Notification:** (Who should be informed in a real environment.)
- **Rule tuning:** (Threshold, field match, source filter, or no change.)
- **Data handling:** (Redact, retain locally, or remove local output as appropriate.)
- **Follow-up tasks:**

## Lessons

- **What worked:**
- **What was noisy or unclear:**
- **What to change next:** (source config, rule, runbook step, or documentation)
