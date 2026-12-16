# Research and further reading

These references are starting points for understanding the tools and standards behind this lab. They are external resources; follow their official docs for current details.

## Wazuh

- **Wazuh Docker deployment guide:** https://documentation.wazuh.com/current/deployment-options/docker/wazuh-container.html
  - Official instructions for deploying Wazuh components with Docker, including single-node and multi-node options, prerequisites, and access notes.
- **Wazuh Docker repository:** https://github.com/wazuh/wazuh-docker
  - The source repository for Wazuh's Docker deployment assets. Useful for seeing the actual compose files and versioned changes, but the documentation site should be the first stop.

## Detection formats

- **Sigma specification:** https://github.com/SigmaHQ/sigma-specification
  - The official specification for Sigma rules. Use it to understand how vendor-neutral detections are structured. This repo's JSON rules are Sigma-inspired, not full Sigma YAML rules.
- **Sigma project site/spec overview:** https://sigmahq.io/sigma-specification/
  - A readable overview of the Sigma specification and related documents.

## ATT&CK

- **MITRE ATT&CK technique T1110.001 (Password Guessing):** https://attack.mitre.org/techniques/T1110/001/
  - The technique referenced by the lab's failed-login/brute-force examples. Useful for learning how ATT&CK describes behavior, platforms, and mitigations.
- **MITRE ATT&CK home:** https://attack.mitre.org/
  - Entry point for the full ATT&CK matrix and technique catalog.

## Logging guidance

- **OWASP Logging Cheat Sheet:** https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
  - Practical guidance on what application logs should capture, how to structure them, and what to avoid (such as logging secrets). Useful when designing or reviewing event schemas.

## How to use these references

- Use Wazuh docs when you want a real platform deployment path.
- Use Sigma and ATT&CK when writing or explaining detections.
- Use the OWASP logging cheat sheet when deciding what fields belong in an event and how to handle sensitive data.
