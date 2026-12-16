'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../src/server');

test('HTTP dashboard and API return usable data', async (t) => {
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(() => new Promise((resolve) => server.close(resolve)));

  const health = await fetch(`${base}/api/health`).then((response) => response.json());
  assert.equal(health.status, 'ok');

  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Mini SOC Lab/);

  const alerts = await fetch(`${base}/api/alerts`).then((response) => response.json());
  const events = await fetch(`${base}/api/events?limit=5`).then((response) => response.json());
  assert.ok(Array.isArray(alerts));
  assert.ok(Array.isArray(events));
  assert.ok(events.length <= 5);

  const regenerated = await fetch(`${base}/api/demo/run`, { method: 'POST' }).then((response) => response.json());
  assert.equal(regenerated.ok, true);
  assert.equal(regenerated.alerts, alerts.length);
});
