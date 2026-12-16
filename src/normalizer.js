'use strict';

function emptyEvent(record) {
  return {
    id: record.id,
    timestamp: record.timestamp,
    source: record.source,
    tags: record.tags || [],
    event: {},
    user: {},
    process: {},
    service: {},
    http: {},
    dns: {},
    file: {},
    raw: record.raw
  };
}

function parseLinuxAuth(event) {
  const raw = String(event.raw || '');

  const failed = raw.match(/Failed password for (?:invalid user )?([^\s]+) from (\S+) port/);
  if (failed) {
    event.event.action = 'login_failure';
    event.event.outcome = 'failure';
    event.user.name = failed[1];
    event.source_ip = failed[2];
    return event;
  }

  const accepted = raw.match(/Accepted password for ([^\s]+) from (\S+) port/);
  if (accepted) {
    event.event.action = 'login_success';
    event.event.outcome = 'success';
    event.user.name = accepted[1];
    event.source_ip = accepted[2];
  }

  return event;
}

function parseSysmon(event) {
  let data;
  try {
    data = JSON.parse(event.raw);
  } catch {
    return event;
  }

  if (data.event_id === 1) {
    event.event.action = 'process_create';
    event.event.id = 1;
    event.process.command_line = data.command_line || '';
    event.process.name = basename(data.image);
    event.process.parent = basename(data.parent_image);
    event.user.name = data.user || '';
  } else if (data.event_id === 6) {
    event.event.action = 'service_install';
    event.event.id = 6;
    event.service.name = data.service_name || '';
    event.service.path = data.service_path || '';
    event.process.name = basename(data.image);
  }

  return event;
}

function parseWeb(event) {
  const raw = String(event.raw || '');
  const match = raw.match(/^(\S+) \S+ \S+ \[[^\]]+\] "(\S+) (\S+) [^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"/);
  if (!match) return event;

  event.source_ip = match[1];
  event.event.action = 'http_request';
  event.http.method = match[2];
  event.http.path = match[3];
  event.http.status = Number(match[4]);
  event.http.user_agent = match[5];
  event.event.outcome = event.http.status >= 400 ? 'failure' : 'success';
  return event;
}

function parseDns(event) {
  let data;
  try {
    data = JSON.parse(event.raw);
  } catch {
    return event;
  }

  event.event.action = 'dns_query';
  event.source_ip = data.client || '';
  event.dns.question = data.query || '';
  event.dns.response = data.response || '';
  return event;
}

function basename(path) {
  if (!path) return '';
  return String(path).split(/[\\/]/).pop();
}

function normalizeEvent(record) {
  const event = emptyEvent(record);

  switch (record.source) {
    case 'linux-auth':
      return parseLinuxAuth(event);
    case 'windows-sysmon':
      return parseSysmon(event);
    case 'web':
      return parseWeb(event);
    case 'dns':
      return parseDns(event);
    default:
      event.event.action = 'unknown';
      return event;
  }
}

function normalizeEvents(records) {
  return records.map(normalizeEvent);
}

module.exports = { normalizeEvent, normalizeEvents };
