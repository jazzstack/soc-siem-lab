'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { collectAll, collectFile, parseSyslogTime, summarizeSources } = require('../src/collector');

test('parseSyslogTime converts a syslog timestamp to ISO format', () => {
  const value = parseSyslogTime('Dec 16 10:00:00 lab sshd[1]: Accepted password for alex from 10.0.0.2 port 1 ssh2');
  assert.match(value, /^\d{4}-12-16T10:00:00\.000Z$/);
});

test('file-syslog collection is incremental and records raw lines', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soc-collector-'));
  const logFile = path.join(dir, 'auth.log');
  fs.writeFileSync(logFile, 'Dec 16 10:00:00 lab sshd[1]: Failed password for alex from 10.42.0.9 port 1 ssh2\n');

  const source = {
    id: 'test-auth',
    type: 'file-syslog',
    path: logFile,
    source: 'linux-auth',
    tags: ['auth']
  };
  const state = {};

  const first = collectFile(source, state);
  assert.equal(first.records.length, 1);
  assert.equal(first.records[0].source, 'linux-auth');
  assert.match(first.records[0].raw, /Failed password/);

  const second = collectFile(source, state);
  assert.equal(second.records.length, 0);

  fs.appendFileSync(logFile, 'Dec 16 10:01:00 lab sshd[1]: Accepted password for mira from 10.42.0.30 port 2 ssh2\n');
  const third = collectFile(source, state);
  assert.equal(third.records.length, 1);
  assert.match(third.records[0].raw, /Accepted password/);

  fs.rmSync(dir, { recursive: true, force: true });
});

test('collectAll reports disabled and unavailable sources without throwing', async () => {
  const result = await collectAll({
    sources: [
      { id: 'off', type: 'file-syslog', path: 'missing.log', enabled: false },
      { id: 'missing', type: 'file-syslog', path: 'definitely-missing-auth.log', source: 'linux-auth' },
      {
        id: 'sysmon',
        type: 'windows-eventlog',
        channel: 'Microsoft-Windows-Sysmon/Operational',
        enabled: false
      }
    ],
    skipStateWrite: true
  });

  assert.equal(result.records.length, 0);
  assert.equal(result.sourceResults[0].status, 'disabled');
  assert.equal(result.sourceResults[1].status, 'unavailable');
  assert.equal(result.sourceResults[2].status, 'disabled');
  assert.ok(result.errors.length >= 1);
  assert.equal(summarizeSources(result.sources).length, 3);
});
