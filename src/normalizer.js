'use strict';

function emptyEvent(record) {
  return {
    id: record.id,
    timestamp: record.timestamp,
    source: record.source,
    channel: record.channel,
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

function decodeXml(value) {
  return String(value || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseXml(raw) {
  const data = {};
  const system = {};

  for (const match of String(raw || '').matchAll(/<Data Name="([^"]+)"[^>]*>([\s\S]*?)<\/Data>/g)) {
    data[match[1]] = decodeXml(match[2]).trim();
  }
  for (const tag of ['EventID', 'SystemTime', 'Computer', 'EventRecordID']) {
    const match = String(raw || '').match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`));
    if (match) system[tag] = decodeXml(match[1]).trim();
  }

  return { data, system };
}

function parseLinuxAuth(event) {
  const raw = String(event.raw || '');

  const failed = raw.match(/Failed (?:password|publickey) for (?:invalid user )?([^\s]+) from (\S+) port/);
  if (failed) {
    event.event.action = 'login_failure';
    event.event.outcome = 'failure';
    event.user.name = failed[1];
    event.source_ip = failed[2];
    return event;
  }

  const accepted = raw.match(/Accepted (?:password|publickey) for ([^\s]+) from (\S+) port/);
  if (accepted) {
    event.event.action = 'login_success';
    event.event.outcome = 'success';
    event.user.name = accepted[1];
    event.source_ip = accepted[2];
  }

  return event;
}

function parseWindowsEvent(event) {
  const { data, system } = parseXml(event.raw);
  const id = Number(data.EventID || system.EventID || event.eventId || 0);
  event.event.id = id;
  event.user.name = data.TargetUserName || data.SubjectUserName || '';
  event.source_ip = data.IpAddress || '';

  if (id === 4624 || id === 4625) {
    event.event.action = id === 4624 ? 'login_success' : 'login_failure';
    event.event.outcome = id === 4624 ? 'success' : 'failure';
    event.user.name = data.TargetUserName || data.SubjectUserName || '';
  } else if (id === 4688) {
    event.event.action = 'process_create';
    event.event.outcome = 'success';
    event.process.name = basename(data.NewProcessName || data.Image || '');
    event.process.command_line = data.CommandLine || '';
    event.process.parent = basename(data.ParentProcessName || '');
    event.user.name = data.SubjectUserName || event.user.name;
  } else if (id === 7045) {
    event.event.action = 'service_install';
    event.event.outcome = 'success';
    event.service.name = data.ServiceName || '';
    event.service.path = data.ImagePath || '';
    event.user.name = data.SubjectUserName || event.user.name;
  } else {
    event.event.action = `windows_event_${id || 'unknown'}`;
  }

  return event;
}

function parseSysmon(event) {
  let data;
  let system = {};
  try {
    data = JSON.parse(event.raw);
  } catch {
    const parsedXml = parseXml(event.raw);
    data = parsedXml.data;
    system = parsedXml.system;
  }

  const id = Number(data.event_id || data.EventID || system.EventID || event.eventId || 0);
  event.event.id = id;

  if (id === 1) {
    event.event.action = 'process_create';
    event.event.outcome = 'success';
    event.process.command_line = data.command_line || data.CommandLine || '';
    event.process.name = basename(data.image || data.Image || '');
    event.process.parent = basename(data.parent_image || data.ParentImage || '');
    event.user.name = data.user || data.User || '';
  } else if (id === 6) {
    event.event.action = 'service_install';
    event.event.outcome = 'success';
    event.service.name = data.service_name || data.ServiceName || '';
    event.service.path = data.service_path || data.ImagePath || '';
    event.process.name = basename(data.image || data.Image || '');
    event.user.name = data.user || data.User || '';
  } else {
    event.event.action = `sysmon_event_${id || 'unknown'}`;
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
  event.event.outcome = 'success';
  event.source_ip = data.client || '';
  event.dns.question = data.query || '';
  event.dns.response = data.response || '';
  return event;
}

function basename(pathValue) {
  if (!pathValue) return '';
  return String(pathValue).split(/[\\/]/).pop();
}

function normalizeEvent(record) {
  const event = emptyEvent(record);

  if (record.event && typeof record.event === 'object') {
    event.event = { ...record.event };
    event.user = { ...(record.user || {}) };
    event.process = { ...(record.process || {}) };
    event.service = { ...(record.service || {}) };
    event.http = { ...(record.http || {}) };
    event.dns = { ...(record.dns || {}) };
    event.source_ip = record.source_ip;
    return event;
  }

  switch (record.source) {
    case 'linux-auth':
      return parseLinuxAuth(event);
    case 'windows-eventlog':
      return parseWindowsEvent(event);
    case 'sysmon':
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
