# Research and references

These references are starting points for understanding the tools and standards behind this lab. Follow the official docs for current details.

## Local logging and collection

- Syslog overview: https://datatracker.ietf.org/doc/html/rfc5424
  - Background on the syslog message format used by many local Unix/Linux logs.
- Microsoft Windows Event Log documentation: https://learn.microsoft.com/windows/win32/eventlog/event-logging
  - Official material for Windows event logging concepts.
- `wevtutil` reference: https://learn.microsoft.com/windows-server/administration/windows-commands/wevtutil
  - Command-line tool used by this project's `windows-eventlog` source through `execFile`.
- Sysmon documentation: https://learn.microsoft.com/sysinternals/downloads/sysmon
  - Official Sysmon page. Sysmon logs must be enabled and configured on the system before this collector can read them.

## Detection formats

- Sigma specification: https://github.com/SigmaHQ/sigma-specification
  - Official specification for Sigma rules. This project uses simple JSON rules, not full Sigma YAML.
- Sigma project overview: https://sigmahq.io/sigma-specification/
  - A readable introduction to the specification.

## ATT&CK

- MITRE ATT&CK home: https://attack.mitre.org/
  - Entry point for the technique catalog.
- T1110.001 Password Guessing: https://attack.mitre.org/techniques/T1110/001/
  - Technique referenced by repeated failed-login detections.
- T1059.001 PowerShell: https://attack.mitre.org/techniques/T1059/001/
  - Technique referenced by suspicious PowerShell command-line detections.

## Logging guidance

- OWASP Logging Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
  - Practical guidance on what to log, how to structure fields, and what sensitive data to avoid.
- NIST SP 800-92 Guide to Computer Security Log Management: https://csrc.nist.gov/pubs/sp/800/92/final
  - Background on log management practices.

## Wazuh (optional)

- Wazuh documentation: https://documentation.wazuh.com/
- Wazuh Docker deployment options: https://documentation.wazuh.com/current/deployment-options/docker/index.html
- Wazuh Docker repository: https://github.com/wazuh/wazuh-docker

Wazuh content in `deploy/wazuh/` is optional and separate from this local collector.

## How to use these references

- Use syslog, Windows Event Log, and `wevtutil` docs when configuring sources.
- Use Sigma and ATT&CK when writing or explaining rules.
- Use OWASP and NIST guidance when deciding what to collect and what to avoid collecting.
- Use Wazuh docs only if you are setting up the optional platform separately.

Keep collection local and authorized. Redact sensitive values before sharing notes or samples.
