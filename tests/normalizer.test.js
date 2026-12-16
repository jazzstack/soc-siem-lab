'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEvent } = require('../src/normalizer');

test('normalizes a failed Linux SSH login from a real auth.log line', () => {
  const event = normalizeEvent({
    id: 'evt-1',
    timestamp: '2026-12-16T10:00:00Z',
    source: 'linux-auth',
    raw: 'Dec 16 10:00:00 soc-lab sshd[1841]: Failed password for invalid user admin from 10.42.0.9 port 54321 ssh2'
  });

  assert.equal(event.event.action, 'login_failure');
  assert.equal(event.event.outcome, 'failure');
  assert.equal(event.user.name, 'admin');
  assert.equal(event.source_ip, '10.42.0.9');
});

test('normalizes Windows Security XML from windows-eventlog', () => {
  const failure = normalizeEvent({
    id: 'evt-win-4625',
    timestamp: '2026-12-16T10:05:00Z',
    source: 'windows-eventlog',
    channel: 'Security',
    raw: "<Event><System><EventID>4625</EventID><Computer>win01.lab</Computer></System><EventData><Data Name=\"TargetUserName\">jdoe</Data><Data Name=\"IpAddress\">10.42.0.21</Data></EventData></Event>"
  });

  assert.equal(failure.event.id, 4625);
  assert.equal(failure.event.action, 'login_failure');
  assert.equal(failure.user.name, 'jdoe');
  assert.equal(failure.source_ip, '10.42.0.21');

  const process = normalizeEvent({
    id: 'evt-win-4688',
    timestamp: '2026-12-16T10:06:00Z',
    source: 'windows-eventlog',
    raw: "<Event><System><EventID>4688</EventID></System><EventData><Data Name=\"SubjectUserName\">jdoe</Data><Data Name=\"NewProcessName\">C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe</Data><Data Name=\"CommandLine\">powershell.exe -enc abc</Data><Data Name=\"ParentProcessName\">C:\\Windows\\System32\\cmd.exe</Data></EventData></Event>"
  });

  assert.equal(process.event.action, 'process_create');
  assert.equal(process.process.name, 'powershell.exe');
  assert.equal(process.process.command_line, 'powershell.exe -enc abc');
  assert.equal(process.process.parent, 'cmd.exe');

  const service = normalizeEvent({
    id: 'evt-win-7045',
    timestamp: '2026-12-16T10:08:00Z',
    source: 'windows-eventlog',
    raw: "<Event><System><EventID>7045</EventID></System><EventData><Data Name=\"ServiceName\">UpdaterSvc</Data><Data Name=\"ImagePath\">C:\\Users\\jdoe\\AppData\\Local\\Temp\\updater.exe</Data></EventData></Event>"
  });

  assert.equal(service.event.action, 'service_install');
  assert.equal(service.service.name, 'UpdaterSvc');
  assert.match(service.service.path, /Temp/);
});

test('normalizes Sysmon JSON and XML into process and service events', () => {
  const processEvent = normalizeEvent({
    id: 'evt-sysmon-1',
    timestamp: '2026-12-16T10:09:00Z',
    source: 'sysmon',
    raw: JSON.stringify({
      event_id: 1,
      image: 'C:\\Windows\\System32\\powershell.exe',
      command_line: 'powershell.exe -enc abc',
      parent_image: 'C:\\Windows\\explorer.exe'
    })
  });

  assert.equal(processEvent.event.id, 1);
  assert.equal(processEvent.event.action, 'process_create');
  assert.equal(processEvent.process.name, 'powershell.exe');
  assert.equal(processEvent.process.parent, 'explorer.exe');

  const xmlService = normalizeEvent({
    id: 'evt-sysmon-6',
    timestamp: '2026-12-16T10:10:00Z',
    source: 'sysmon',
    raw: "<Event><System><EventID>6</EventID></System><EventData><Data Name=\"ServiceName\">HelperSvc</Data><Data Name=\"ImagePath\">/tmp/helper</Data></EventData></Event>"
  });

  assert.equal(xmlService.event.id, 6);
  assert.equal(xmlService.event.action, 'service_install');
  assert.equal(xmlService.service.name, 'HelperSvc');
});

test('normalizes web, DNS, and already-normalized JSONL records', () => {
  const webEvent = normalizeEvent({
    id: 'evt-4',
    timestamp: '2026-12-16T10:12:00Z',
    source: 'web',
    raw: '10.42.0.44 - - [16/Dec/2026:10:12:00 +0000] "GET /admin HTTP/1.1" 404 232 "-" "lab-check/1.0"'
  });

  assert.equal(webEvent.event.action, 'http_request');
  assert.equal(webEvent.http.path, '/admin');
  assert.equal(webEvent.http.status, 404);

  const dnsEvent = normalizeEvent({
    id: 'evt-5',
    timestamp: '2026-12-16T10:14:00Z',
    source: 'dns',
    raw: JSON.stringify({ client: '10.42.0.20', query: 'bad.example.test', response: 'NOERROR' })
  });

  assert.equal(dnsEvent.event.action, 'dns_query');
  assert.equal(dnsEvent.dns.question, 'bad.example.test');

  const alreadyNormalized = normalizeEvent({
    id: 'evt-6',
    timestamp: '2026-12-16T10:15:00Z',
    source: 'custom',
    event: { action: 'custom_action' },
    user: { name: 'alex' },
    raw: '{}'
  });

  assert.equal(alreadyNormalized.event.action, 'custom_action');
  assert.equal(alreadyNormalized.user.name, 'alex');
});

test('unknown sources fall back to an unknown action instead of throwing', () => {
  const event = normalizeEvent({
    id: 'evt-7',
    timestamp: '2026-12-16T10:16:00Z',
    source: 'unknown',
    raw: 'anything'
  });

  assert.equal(event.event.action, 'unknown');
  assert.equal(event.raw, 'anything');
});
