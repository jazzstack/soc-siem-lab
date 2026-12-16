# Wazuh deployment snippets (optional lab)

This folder contains small, **unverified** Wazuh configuration snippets for a lab or authorized environment. They are meant to complement this repo's mini SIEM detections, not replace the Node.js demo.

Nothing here is deployed or tested by this repository. Review and adapt every snippet to your Wazuh version, decoder output, and local policy before using it.

## What these files are

| File | Purpose |
| --- | --- |
| `local_rules.xml` | Custom local rules (ID range 100000+) that mirror the lab detections: repeated Windows failed logons, encoded PowerShell, suspicious service install from a Temp path, and Sysmon encoded PowerShell. |
| `ossec.conf.snippet.xml` | Snippet showing where to include local rules and how to collect the Windows Event Log channels used by these rules. It is not a full `ossec.conf`. |
| `notes.md` | Verification, reload, false-positive, retention, and handling notes. |

## How this fits in Wazuh

- **Wazuh manager**: runs analysis, correlation, and alerting. Place custom rules in the manager's local rules file (commonly `/var/ossec/etc/rules/local_rules.xml` on Linux manager installs) and include it from `ossec.conf`. The exact path depends on your deployment.
- **Windows agents**: collect local Windows Event Log channels and forward events to the manager. The `<localfile>` blocks in `ossec.conf.snippet` belong in the agent configuration (or in centralized agent configuration pushed by the manager) on Windows endpoints you are authorized to monitor.
- **Rule flow**: Wazuh decoders parse Windows events into fields (for example `win.system.eventID`, `win.eventdata.commandLine`). The custom rules in `local_rules.xml` match those fields and raise alerts. Base rule IDs and field names can differ by Wazuh version and decoder; confirm them with Wazuh's rule test tool before relying on them.

## Mapping to this repo's detections

| SOC lab rule | Wazuh snippet rule(s) | Signal |
| --- | --- | --- |
| `SOC-001` (Linux SSH brute force) | Not duplicated here (Linux/sshd) | See the Wazuh docs/sample in `docs/06-wazuh-optional.md` for the SSH example. |
| `SOC-002` (Encoded PowerShell) | `100110` / `100111` | Windows Security 4688 or Sysmon Event ID 1 with `-enc` / `FromBase64String` in the command line. |
| `SOC-003` (Suspicious service install) | `100120` | Windows System 7045 service install where the image path is under a Temp directory. |
| (Windows auth equivalent) | `100100` / `100101` | Windows Security 4625 repeated failed logons from the same source IP. |

The SSH brute-force rule is intentionally not repeated; the existing optional doc already covers it. The rules here focus on the Windows-side detections that map to the repo's scenarios.

## Before you use these snippets

1. Use only on systems and logs you own or are explicitly authorized to monitor.
2. Deploy in an isolated lab/VM network first. Change default passwords and review exposed ports.
3. Confirm base rule IDs and field names with `wazuh-logtest` (or the rule test tool for your version).
4. Tune thresholds and allowlists for your environment; expect false positives.

## Official Wazuh resources

- Wazuh documentation (start here for installation and deployment options): https://documentation.wazuh.com/
- Wazuh source repository: https://github.com/wazuh/wazuh
- Wazuh ruleset reference: https://documentation.wazuh.com/current/user-manual/ruleset/index.html
- Local rules and decoders: https://documentation.wazuh.com/current/user-manual/ruleset/rules/custom.html
- Windows Log Collection (agent): https://documentation.wazuh.com/current/user-manual/capabilities/log-data-collection/how-it-works.html
- Agent configuration reference (`localfile`): https://documentation.wazuh.com/current/user-manual/reference/ossec-conf/localfile.html

Follow the versioned installation instructions in the official docs. Do not copy a full deployment configuration from an untrusted source without reviewing it.
