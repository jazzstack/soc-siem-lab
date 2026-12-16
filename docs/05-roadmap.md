# Roadmap

This roadmap is honest about scope. The core value of this repo is a small, readable SOC/SIEM practice loop. Items below are grouped by what exists now and what would be future work.

## Exists now

- **Synthetic event simulator:** Generates practice security events so the lab can run without real data.
- **Normalization step:** Converts events into a consistent shape for detection.
- **JSON detection rules:** Sigma-inspired rules stored as JSON and checked with validation.
- **Threshold correlation:** Supports count-over-time patterns such as repeated failed logins.
- **Alerts, dashboard, and API:** Basic surfaces for reviewing detection results.
- **Tests and CI:** Automated checks for rule structure and core behavior.
- **Documentation and runbook:** Beginner explanation, architecture notes, triage flow, and incident template.
- **Optional Wazuh notes:** Guidance for trying a real platform separately from the mini SIEM.

## Next improvements

- **More log sources:** Add synthetic cloud audit, firewall, identity-provider, Windows Registry, and network-connection events. Keep them synthetic and clearly labeled.
- **Better rule coverage:** Expand rules for the included scenarios and document expected false positives.
- **Case management:** Let an analyst attach notes, status, and verdicts to an alert or case.
- **Timeline view:** Show related events before and after an alert in one place.
- **Rule tuning workflow:** Make it easier to test a rule change against sample events and record why it changed.

## Future (larger scope)

- **Authentication and RBAC:** Add user accounts and role-based access if the project ever grows beyond a local single-user lab.
- **Real Wazuh integration:** Connect real Wazuh alerts or agent data in an isolated lab environment, with clear setup and security warnings.
- **ATT&CK coverage dashboard:** Show which techniques are covered by rules and where coverage is missing.
- **Retention policy:** Define how long events and alerts are kept, how they are deleted, and what data should never be collected.
- **Import/export:** Support importing external sample logs (sanitized) and exporting cases for review.
- **Hardening:** Add configuration validation, safer defaults, and deployment guidance only if the project becomes a hosted tool.

## Out of scope

- Production SIEM replacement.
- Real-time endpoint protection or automated blocking.
- Offensive tooling, exploitation guides, or scanning instructions for real targets.
- Collecting or storing sensitive production logs in this repository.
