# Roadmap

This roadmap keeps the project honest. The current value is a small, readable local log collector with simple detections. Items below are grouped by what exists now and what would be future work.

## Exists now

- **Local log ingestion:** Reads configured local sources from `config/sources.json`.
- **Source types:** `file-jsonl`, `file-syslog`, and `windows-eventlog`.
- **Windows event collection:** Uses `wevtutil` through `execFile` (no shell) for local Windows channels such as Security, System, and Sysmon.
- **Normalization:** Converts collected records into a common event shape.
- **JSON detection rules:** Readable rules with validation and self-tests.
- **JSONL persistence:** Writes `data/events.jsonl` and `data/alerts.jsonl` (gitignored).
- **Local API and dashboard:** Basic endpoints and a local review view at `http://localhost:3000`.
- **Manual and automatic collection:** `npm run collect` for one pass; `npm start` can auto-collect when `AUTO_COLLECT` is not `0`.
- **Optional smoke test:** `npm run demo` for synthetic pipeline checks.

## Next improvements

- **Better source health reporting:** Clearer per-source errors, last-run times, and record counts.
- **More normalization coverage:** Better field extraction for common Windows, syslog, and JSON log shapes.
- **Safer config validation:** Stronger checks for `config/sources.json` with helpful error messages.
- **Rule coverage:** More rules mapped to the real log sources this collector supports.
- **Triage workflow:** Better filtering, alert status, and notes in the local UI.
- **Data handling controls:** Simple options for local retention limits and redaction guidance.

## Future (larger scope)

- **Case management:** Track alert status, analyst notes, and verdict history.
- **Timeline view:** Show related events before and after an alert.
- **Additional local source types:** Only if they can be collected safely and parsed clearly.
- **ATT&CK coverage view:** Show which techniques the current rules cover and where gaps remain.
- **Export/import:** Sanitized sample export/import for testing and training.
- **Hardening:** Authentication, access control, and deployment guidance only if the project becomes a hosted tool.

## Out of scope

- Production SIEM replacement.
- Always-on remote collection across networks.
- Guaranteed detection coverage.
- Malware, exploitation tooling, or unauthorized access workflows.
- Storing sensitive production logs in this repository.
