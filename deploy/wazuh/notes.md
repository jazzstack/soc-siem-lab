# Notes (lab / authorized use only)

These snippets are unverified and not deployed by this repository. Use them as a starting point, then validate in your own lab.

## Verify rules before trusting them

- **Test with the Wazuh rule test tool.** On a manager, run `wazuh-logtest` (name may differ by version) and paste a representative Windows event. Confirm:
  - the expected decoder is applied,
  - the base rule (`if_sid` / `if_group`) matches,
  - your custom rule fires at the intended level,
  - fields like `win.system.eventID`, `win.eventdata.ipAddress`, `win.eventdata.commandLine`, and `win.eventdata.imagePath` exist with the names your rule expects.
- **Confirm base rule IDs.** The `if_sid` values in `local_rules.xml` (e.g. 60122, 60106, 60009) are common in some Wazuh 4.x rulesets but can differ. A wrong `if_sid` means the rule never chains. Prefer verifying against your installed ruleset over copying IDs blindly.
- **Check for duplicate alerts.** The file includes fallback variants (100121, 100131). Enable only the variant that fits your ruleset, or tighten them so only one matches.

## Apply and reload

- After editing rules on the manager, restart or reload the manager as appropriate for your version (for example `systemctl restart wazuh-manager` on a systemd Linux host). Check the manager log for rule syntax errors; a bad rule file can prevent rules from loading.
- After editing an agent `ossec.conf`, restart/reload the agent (Windows: restart the "Wazuh" service; Linux: `systemctl restart wazuh-agent`). Confirm the agent reconnects and is `active`.
- If using centralized configuration (`agent.conf`), validate the rendered config and allow time for agents to pull it.

## False positives and tuning

- **4625 brute force (100100/100101):** Users mistyping passwords, stale cached credentials, service accounts with expired passwords, and vulnerability scanners can all trigger bursts. Tune `frequency`/`timeframe`, exclude known scanner IPs via CDB lists or rule conditions, and consider correlating per target user.
- **Encoded PowerShell (100110/100130/100131):** Legitimate admin scripts, software deployment tools (SCCM/Intune), and some management agents use `-EncodedCommand`. Baseline known-good command lines, exclude signed/known parent processes where appropriate, and review the decoded command before escalating.
- **Service install from Temp (100120/100121):** Some legitimate installers briefly stage a service binary in a Temp location (rare, but possible). Confirm the binary path, signature, hash, and the installing user/process. Treat as higher confidence when combined with other suspicious signals.
- Record tuning decisions and known-benign exceptions so future analysts understand why an alert was suppressed.

## Log retention and handling

- Keep retention aligned with your lab policy and disk budget. Security and Sysmon channels can grow quickly, especially with process-creation auditing enabled.
- Store logs and alerts on systems you control. Restrict access to authorized personnel.
- **Do not commit real logs, alerts, pcaps, dumps, or screenshots containing sensitive data to git.** This repo is for synthetic/lab content; keep real telemetry out of version control.
- If you export evidence for an incident note, redact usernames, hostnames, IPs, and tokens as required by your policy.

## Safe lab practice

- Test in an isolated VM/network. Do not point rules or agents at production systems without authorization and change control.
- Change default credentials and limit exposed ports on any Wazuh deployment.
- Verify that Windows auditing/Sysmon is configured intentionally; enabling process-creation command-line logging increases log volume and may capture sensitive arguments.
- "Alert fired" is not proof of compromise. Confirm with supporting evidence (process tree, user context, host state, network activity) before taking action.

## Reference

- Wazuh documentation: https://documentation.wazuh.com/
- Wazuh repository: https://github.com/wazuh/wazuh
- Ruleset and custom rules: https://documentation.wazuh.com/current/user-manual/ruleset/rules/custom.html
- Log data collection: https://documentation.wazuh.com/current/user-manual/capabilities/log-data-collection/index.html
- Localfile reference: https://documentation.wazuh.com/current/user-manual/reference/ossec-conf/localfile.html
