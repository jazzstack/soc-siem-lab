'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { generateEvents } = require('../src/simulator');
const { runPipeline } = require('../src/pipeline');

test('simulator remains a deterministic smoke-test source', () => {
  const first = generateEvents();
  const second = generateEvents();

  assert.deepEqual(first, second);
  assert.ok(first.length >= 20);
  assert.ok(first.every((record) => record.raw && record.timestamp && record.source));
});

test('pipeline requires explicit records and never injects synthetic events', () => {
  const result = runPipeline();
  assert.equal(result.addedEvents, 0);
  assert.deepEqual(result.events, []);
  assert.deepEqual(result.alerts, []);
});

test('full pipeline turns real-shaped records into alerts with evidence', () => {
  const { events, alerts } = runPipeline({ records: generateEvents() });
  const alertIds = new Set(alerts.map((alert) => alert.ruleId));

  assert.ok(events.length >= 20);
  assert.ok(alerts.length >= 5);
  for (const ruleId of ['SOC-001', 'SOC-002', 'SOC-003', 'SOC-004', 'SOC-005']) {
    assert.ok(alertIds.has(ruleId), `expected an alert from ${ruleId}`);
  }

  for (const alert of alerts) {
    assert.ok(alert.id);
    assert.ok(alert.title);
    assert.ok(['low', 'medium', 'high', 'critical'].includes(alert.severity));
    assert.ok(alert.timestamp);
    assert.ok(alert.evidence.length > 0);
  }
});

test('benign records do not create alerts on their own', () => {
  const { alerts } = runPipeline({
    records: generateEvents().filter((record) => record.tags.includes('benign'))
  });

  assert.deepEqual(alerts, []);
});

test('persist mode appends normalized events and alerts to the data directory', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soc-pipeline-'));
  process.env.SOC_DATA_DIR = dir;
  t.after(() => {
    delete process.env.SOC_DATA_DIR;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const records = generateEvents();
  const result = runPipeline({ records, persist: true });

  assert.ok(fs.existsSync(path.join(dir, 'events.jsonl')));
  assert.ok(fs.existsSync(path.join(dir, 'alerts.jsonl')));
  assert.equal(result.events.length, records.length);
  assert.ok(result.alerts.length > 0);

  const snapshot = runPipeline();
  assert.equal(snapshot.store.listEvents(1000).length, records.length);
  assert.equal(snapshot.store.listAlerts().length, result.alerts.length);
});
