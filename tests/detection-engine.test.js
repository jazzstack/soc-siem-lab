'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DetectionEngine, getField, matchesExpression } = require('../src/detection-engine');

function event(id, overrides = {}) {
  return {
    id,
    timestamp: '2026-12-16T10:00:00Z',
    source: 'linux-auth',
    event: { action: 'login_failure' },
    user: { name: 'admin' },
    source_ip: '10.42.0.9',
    ...overrides
  };
}

test('getField resolves nested paths without throwing', () => {
  const sample = event('evt-1', { process: { command_line: 'powershell.exe -enc abc' } });
  assert.equal(getField(sample, 'process.command_line'), 'powershell.exe -enc abc');
  assert.equal(getField(sample, 'process.missing.value'), undefined);
});

test('match expressions support all and any clauses', () => {
  const sample = event('evt-1', { http: { status: 404 } });

  assert.equal(matchesExpression(sample, {
    all: [
      { field: 'event.action', equals: 'login_failure' },
      { field: 'source_ip', equals: '10.42.0.9' }
    ]
  }), true);

  assert.equal(matchesExpression(sample, {
    any: [
      { field: 'http.status', gte: 400 },
      { field: 'user.name', equals: 'admin' }
    ]
  }), true);

  assert.equal(matchesExpression(sample, {
    all: [{ field: 'http.status', lte: 399 }]
  }), false);
});

test('match rules raise one alert for a matching event', () => {
  const rule = {
    id: 'TEST-001',
    title: 'Encoded command',
    severity: 'high',
    mitre: ['T1059.001'],
    detection: {
      type: 'match',
      match: { all: [{ field: 'process.command_line', contains: '-enc' }] }
    }
  };
  const engine = new DetectionEngine([rule]);
  const alerts = engine.evaluate(event('evt-1', {
    process: { command_line: 'powershell.exe -enc abc' }
  }));

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].ruleId, 'TEST-001');
  assert.deepEqual(alerts[0].mitre, ['T1059.001']);
  assert.deepEqual(alerts[0].evidence, ['evt-1']);
});

test('threshold rules alert only after the configured count inside the window', () => {
  const rule = {
    id: 'TEST-002',
    title: 'Repeated failures',
    severity: 'medium',
    detection: {
      type: 'threshold',
      groupBy: ['source_ip', 'user.name'],
      count: 3,
      withinSeconds: 60,
      match: { all: [{ field: 'event.action', equals: 'login_failure' }] }
    }
  };

  const engine = new DetectionEngine([rule]);
  const events = [
    event('evt-1'),
    event('evt-2', { timestamp: '2026-12-16T10:00:30Z' }),
    event('evt-3', { timestamp: '2026-12-16T10:01:00Z' })
  ];

  assert.equal(engine.evaluate(events[0]).length, 0);
  assert.equal(engine.evaluate(events[1]).length, 0);
  const alerts = engine.evaluate(events[2]);

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventCount, 3);
  assert.deepEqual(alerts[0].evidence, ['evt-1', 'evt-2', 'evt-3']);
});

test('threshold rules do not repeat an alert for the same group and window', () => {
  const rule = {
    id: 'TEST-003',
    title: 'Repeated failures',
    severity: 'low',
    detection: {
      type: 'threshold',
      groupBy: ['source_ip'],
      count: 2,
      withinSeconds: 300,
      match: { all: [{ field: 'event.action', equals: 'login_failure' }] }
    }
  };
  const engine = new DetectionEngine([rule]);
  const events = [
    event('evt-1'),
    event('evt-2', { timestamp: '2026-12-16T10:01:00Z' }),
    event('evt-3', { timestamp: '2026-12-16T10:02:00Z' })
  ];

  assert.equal(engine.evaluateAll(events).length, 1);
});
