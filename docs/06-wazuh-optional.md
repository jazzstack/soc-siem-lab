# Optional Wazuh notes

This project's default mode is a local log collector with simple JSON rules. Wazuh is a separate, optional platform for a fuller SIEM-style deployment. The `deploy/wazuh/` directory contains optional deployment content; none of it is running as part of this project.

## When the local collector is enough

Use the local collector when you want to:

- collect and review logs on one machine;
- read and modify a small pipeline end to end;
- practice normalization, JSON rules, and alert triage;
- keep everything local and gitignored under `data/`.

## When to consider Wazuh

Consider Wazuh when you need:

- agent-based collection across multiple lab hosts;
- a broader ruleset and decoders;
- a web UI with user management;
- centralized alerting;
- a deployment closer to a production SIEM.

Wazuh still needs planning, patching, storage, certificates, passwords, and access control. Do not treat it as automatic security.

## Official starting points

Use official Wazuh documentation for deployment details:

- Wazuh documentation: https://documentation.wazuh.com/
- Wazuh Docker deployment options: https://documentation.wazuh.com/current/deployment-options/docker/index.html
- Wazuh Docker repository: https://github.com/wazuh/wazuh-docker

Follow the versioned instructions in those docs rather than copying a full deployment into this lab.

## Local deployment content

The optional content under `deploy/wazuh/` is for separate use. It does not configure this project to send events to Wazuh, and it does not claim that a Wazuh manager, indexer, dashboard, or agent is running here.

Before using it:

- Review every port and credential.
- Change default passwords.
- Keep it isolated to a lab network or VM.
- Do not connect production endpoints or sensitive log sources.

## Rule differences

Wazuh rules use its own XML rule/decoder format. This project's rules are JSON files evaluated by a small local engine. A rule from one system does not directly transfer to the other.

Example Wazuh local rule shape for repeated SSH failures (not tested in this repository):

```xml
<group name="local,syslog,sshd,authentication_failed,">
  <rule id="100100" level="5">
    <if_sid>5716</if_sid>
    <description>SSH authentication failed (lab example)</description>
    <mitre>
      <id>T1110.001</id>
    </mitre>
    <group>authentication_failed,sshd,</group>
  </rule>

  <rule id="100101" level="10" frequency="5" timeframe="60">
    <if_matched_sid>100100</if_matched_sid>
    <same_srcip />
    <description>Multiple SSH authentication failures from the same source IP (lab example)</description>
    <mitre>
      <id>T1110.001</id>
    </mitre>
    <group>authentication_failures,bruteforce,sshd,</group>
  </rule>
</group>
```

Notes:

- Confirm base rule IDs such as `5716` in your Wazuh version.
- Use a local custom rule ID range appropriate for that deployment.
- Test rules with Wazuh's own tooling.
- Keep initial rules scoped to lab data until you understand the false-positive rate.

## Safety

- Use only authorized lab systems and logs.
- No remote collection by default in this project.
- Do not share raw logs or credentials.
- Redact sensitive values before publishing samples or notes.
