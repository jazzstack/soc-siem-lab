# Incident report template

Use this template to record what an alert showed, what you verified, and what you decided. Keep it short and factual. If a field is unknown, say "unknown" instead of guessing.

## Summary

- **Case ID:**
- **Date opened:**
- **Analyst:**
- **Status:** Open / Monitoring / Closed
- **Alert title:**
- **Rule ID:**
- **Severity:**
- **One-line summary:** (What happened, where, and why it matters.)

## Scope

- **Affected host(s):**
- **Affected user(s):**
- **Source / log type:**
- **Time window:**
- **Related alert IDs:**
- **Systems out of scope:** (What you did not investigate.)

## Timeline

Record times in a consistent timezone (UTC recommended).

| Time | Event | Source / evidence |
| --- | --- | --- |
|  | First relevant event observed |  |
|  | Alert triggered |  |
|  | Analyst review started |  |
|  | Key decision or action |  |
|  | Case closed / handed off |  |

## Evidence

List the exact events and artifacts you reviewed.

- **Event IDs:**
- **Log excerpts / fields:** (Copy only the relevant fields.)
- **Rule details:** (Threshold, condition, or query that matched.)
- **Screenshots:** Only attach screenshots you captured yourself. Do not use placeholder images.
- **Notes on evidence quality:** (Complete, partial, missing context.)

## ATT&CK mapping

Map only when the evidence supports it.

| Technique ID | Name | Why it fits | Confidence |
| --- | --- | --- | --- |
| T1110.001 | Password Guessing (example) | Repeated failed authentication attempts in a short window | Low / Medium / High |

## Verdict

- **Verdict:** True positive / False positive / Benign true positive / Needs context
- **Confidence:** Low / Medium / High
- **Reasoning:** (Cite the evidence. Explain what rules out other explanations.)

## Actions

- **Containment / response:** (For this lab, usually "none"; note if the scenario was only simulated.)
- **Notification:** (Who would be informed in a real environment.)
- **Rule tuning:** (Threshold, allowlist, field change, or no change.)
- **Follow-up tasks:**

## Lessons

- **What worked:**
- **What was noisy or unclear:**
- **What to change next:** (Rule, log source, runbook step, or documentation.)
