'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runPipeline } = require('../src/pipeline');
const { generateEvents } = require('../src/simulator');

test('simulator produces deterministic synthetic records', () => {
  const first = generateEvents();
  const second = generateEvents();

  assert.deepEqual(first, second);
  assert.ok(first.length >= 20);
  assert.ok(first.every((record) => record.raw && record.timestamp && record.source));
});

test('full pipeline turns raw records into alerts with evidence', () => {
  const { events, alerts } = runPipeline();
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
