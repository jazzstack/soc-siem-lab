# SOC basics

This project is a small practice lab for security monitoring. It focuses on the work a junior analyst does after logs are collected: review events, decide what matters, and record what happened.

## SOC and SIEM in plain language

- **SOC (security operations center):** The people, process, and daily routine for monitoring and responding to security signals. A SOC can be one person with a checklist or a full team with shifts.
- **SIEM (security information and event management):** Software that collects logs from different sources, puts them into a common format, and applies rules to surface suspicious activity.
- **Lab:** A safe environment where you can practice without touching production systems. In this repo, "safe" means synthetic events and no real targets.

A useful way to remember it: the SOC is the practice, the SIEM is the tool, and the lab is the place to learn.

## The analyst loop

The mini SIEM in this repo follows a simple version of the analyst loop:

1. **Collect:** The simulator emits synthetic events, such as a failed login or a suspicious process start.
2. **Normalize:** The event is converted into a consistent shape (time, source, user, action, and structured fields).
3. **Detect:** JSON rules look for known patterns. Some rules match one event; others count events over a time window.
4. **Alert:** A match becomes an alert with context about why it fired.
5. **Triage:** An analyst checks the alert, reviews the supporting events, and decides whether it is worth escalating.
6. **Record and tune:** The outcome is written down. Noisy rules get adjusted; missing coverage becomes a backlog item.

## Key terms

| Term | Meaning | Example in this repo |
| --- | --- | --- |
| Event | A single recorded action or observation. | One failed SSH login event for user `alex`. |
| Alert | A signal that a rule matched and deserves review. | "Multiple failed logins" after several failed attempts. |
| Case | The working record for investigating an alert or group of alerts. | A note that tracks evidence, verdict, and next steps. |
| Triage | The first review pass to decide urgency and credibility. | Checking whether failed logins came from a test script or an unknown source. |
| False positive | An alert that fired, but the activity was expected or harmless. | A demo run that intentionally triggers the failed-login rule. |
| True positive | An alert that correctly identified suspicious or unwanted activity. | Repeated login failures that match a brute-force pattern in the lab scenario. |
| MITRE ATT&CK | A public catalog of attacker techniques, used as a shared labeling system. | Mapping repeated login failures to `T1110.001 Password Guessing`. |
| Sigma | A community format for sharing detection logic in a vendor-neutral way. | This repo uses JSON rules that are Sigma-inspired, not full Sigma files. |

## Examples used in this lab

### Failed logins

A single failed login is common. A burst of failures for the same user and source IP is more interesting. The detection rule can count failures in a short window and raise an alert when the threshold is crossed. This is a good example of correlation: one event is noise, many events form a pattern.

### Encoded PowerShell

PowerShell can run encoded commands for legitimate automation, but encoded commands are also used to hide intent. A rule can look for process-start events where the command line contains encoding flags. During triage, the analyst would check the user, host, parent process, and whether the command was part of an expected script.

### Suspicious service

A new or unexpected service can be a persistence mechanism. A rule can flag service creation events with unusual names or paths. The analyst's job is not to panic at the alert; it is to confirm what changed, who changed it, and whether the change matches an approved action.

## What "good" looks like

Good SOC work is calm and evidence-based:

- Start with the alert, then read the underlying events.
- Prefer facts ("5 failed logins in 300 seconds for `admin` from `10.42.0.9`") over guesses.
- Label uncertainty clearly.
- Record why a rule was noisy or useful.
- Keep detections small and understandable.

This repo is meant to build those habits, not to simulate a full enterprise security stack.
