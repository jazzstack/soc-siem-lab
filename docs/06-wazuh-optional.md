# Optional Wazuh path

The mini SIEM in this repo is for learning the detection and triage loop with minimal setup. Wazuh is a better choice when you want a real security platform with agents, rules, dashboards, and operational features.

## When to use Wazuh instead

Use the mini SIEM when you want to:

- read the code end to end;
- understand normalization, rules, and alerts in a small codebase;
- run quick local demos with synthetic data.

Consider Wazuh when you need:

- real agent-based log collection on lab hosts;
- a mature ruleset and decoders;
- a web dashboard and user management;
- centralized alerting across multiple systems;
- an environment closer to what a SOC team might operate.

Do not treat Wazuh as "the easy button" for production. It still needs planning, hardening, storage, patching, and access control.

## Official starting points

Use the official Wazuh documentation and repository for deployment steps:

- Wazuh Docker deployment guide: https://documentation.wazuh.com/current/deployment-options/docker/wazuh-container.html
- Wazuh Docker deployment overview: https://documentation.wazuh.com/current/deployment-options/docker/index.html
- Wazuh Docker repository: https://github.com/wazuh/wazuh-docker

The Wazuh docs describe single-node and multi-node Docker deployments, prerequisites, and certificate/password setup. Follow the versioned instructions in those docs rather than copying a full compose file into this lab.

## Safe lab notes

- Deploy only in an isolated lab network or local VM environment.
- Change default passwords and review exposed ports before starting services.
- Do not connect production endpoints or sensitive log sources to a test deployment.
- Keep the deployment local unless you have a clear reason and appropriate controls.

## Sample custom Wazuh rule (optional, unverified here)

Wazuh rules are different from this repo's JSON rules. The example below shows the shape of a custom local rule for repeated failed SSH logins. It is **not tested in this repository** and may need adjustment for your Wazuh version, decoder fields, and log format.

```xml
<group name="local,syslog,sshd,authentication_failed,">
  <!-- Base rule: match a failed SSH authentication event. -->
  <rule id="100100" level="5">
    <if_sid>5716</if_sid>
    <description>SSH authentication failed (lab example)</description>
    <mitre>
      <id>T1110.001</id>
    </mitre>
    <group>authentication_failed,sshd,</group>
  </rule>

  <!-- Correlation: 5 failures from the same source IP within 60 seconds. -->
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

- `5716` is a common Wazuh SSH failed-auth rule ID in many setups, but confirm it in your deployment before relying on it.
- Use a custom rule ID range reserved for local rules in your Wazuh version (commonly `100000`+).
- Place custom rules in the appropriate local rules file for your deployment and test with Wazuh's rule testing tools.
- Keep the rule scoped to lab data until you understand its false-positive rate.
