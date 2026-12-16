'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEvent } = require('../src/normalizer');

test('normalizes a failed Linux SSH login', () => {
  const event = normalizeEvent({
    id: 'evt-1',
    timestamp: '2026-12-16T10:00:00Z',
    source: 'linux-auth',
    raw: 'Dec 16 10:00:00 soc-lab sshd[1841]: Failed password for invalid user admin from 10.42.0.9 port 54321 ssh2'
  });

  assert.equal(event.event.action, 'login_failure');
  assert.equal(event.user.name, 'admin');
  assert.equal(event.source_ip, '10.42.0.9');
});

test('normalizes Sysmon process and service events', () => {
  const processEvent = normalizeEvent({
    id: 'evt-2',
    timestamp: '2026-12-16T10:08:00Z',
    source: 'windows-sysmon',
    raw: JSON.stringify({
      event_id: 1,
      image: 'C:\\Windows\\System32\\powershell.exe',
      command_line: 'powershell.exe -enc abc',
      parent_image: 'C:\\Windows\\explorer.exe'
    })
  });

  assert.equal(processEvent.event.action, 'process_create');
  assert.equal(processEvent.process.name, 'powershell.exe');
  assert.equal(processEvent.process.command_line, 'powershell.exe -enc abc');
  assert.equal(processEvent.process.parent, 'explorer.exe');

  const serviceEvent = normalizeEvent({
    id: 'evt-3',
    timestamp: '2026-12-16T10:10:00Z',
    source: 'windows-sysmon',
    raw: JSON.stringify({
      event_id: 6,
      service_name: 'UpdateSvc',
      service_path: 'C:\\AppData\\Local\\Temp\\updater.exe'
    })
  });

  assert.equal(serviceEvent.event.action, 'service_install');
  assert.equal(serviceEvent.service.name, 'UpdateSvc');
  assert.match(serviceEvent.service.path, /Temp/);
});

test('normalizes web and DNS records', () => {
  const webEvent = normalizeEvent({
    id: 'evt-4',
    timestamp: '2026-12-16T10:12:00Z',
    source: 'web',
    raw: '10.42.0.44 - - [16/Dec/2026:10:12:00 +0000] "GET /admin HTTP/1.1" 404 232 "-" "lab-scanner/1.0"'
  });

  assert.equal(webEvent.event.action, 'http_request');
  assert.equal(webEvent.http.path, '/admin');
  assert.equal(webEvent.http.status, 404);
  assert.equal(webEvent.http.user_agent, 'lab-scanner/1.0');

  const dnsEvent = normalizeEvent({
    id: 'evt-5',
    timestamp: '2026-12-16T10:14:00Z',
    source: 'dns',
    raw: JSON.stringify({ client: '10.42.0.20', query: 'beacon.testlab.local', response: 'NOERROR' })
  });

  assert.equal(dnsEvent.event.action, 'dns_query');
  assert.equal(dnsEvent.dns.question, 'beacon.testlab.local');
});

test('unknown sources fall back to an unknown action instead of throwing', () => {
  const event = normalizeEvent({
    id: 'evt-6',
    timestamp: '2026-12-16T10:15:00Z',
    source: 'unknown',
    raw: 'anything'
  });

  assert.equal(event.event.action, 'unknown');
  assert.equal(event.raw, 'anything');
});
