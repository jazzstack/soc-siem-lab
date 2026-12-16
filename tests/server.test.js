'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'soc-server-'));
process.env.SOC_DATA_DIR = dataDir;

const { server } = require('../src/server');

test('HTTP dashboard and API return real collector data', async (t) => {
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    delete process.env.SOC_DATA_DIR;
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const health = await fetch(`${base}/api/health`).then((response) => response.json());
  assert.equal(health.status, 'ok');

  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Mini SOC Lab/);

  const sources = await fetch(`${base}/api/sources`).then((response) => response.json());
  assert.ok(Array.isArray(sources));
  assert.ok(sources.some((source) => source.type === 'windows-eventlog'));

  const collected = await fetch(`${base}/api/collect`, { method: 'POST' }).then((response) => response.json());
  assert.equal(collected.ok, true);
  assert.equal(typeof collected.collected, 'number');
  assert.ok(Array.isArray(collected.errors));

  const alerts = await fetch(`${base}/api/alerts`).then((response) => response.json());
  const events = await fetch(`${base}/api/events?limit=5`).then((response) => response.json());
  const summary = await fetch(`${base}/api/summary`).then((response) => response.json());

  assert.ok(Array.isArray(alerts));
  assert.ok(Array.isArray(events));
  assert.ok(events.length <= 5);
  assert.equal(summary.events, collected.totalEvents);
  assert.equal(summary.alerts, collected.totalAlerts);
  assert.equal(summary.rules, 5);
});
