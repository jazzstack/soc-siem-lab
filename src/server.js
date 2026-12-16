'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { collectAll, loadSources, summarizeSources } = require('./collector');
const { loadRules } = require('./detection-engine');
const { loadSnapshot } = require('./file-store');
const { runPipeline } = require('./pipeline');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const AUTO_COLLECT = process.env.AUTO_COLLECT !== '0';

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' }
};

let current = loadSnapshot();

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload, null, 2));
}

function sendStatic(response, pathname) {
  const asset = STATIC_FILES[pathname];
  if (!asset) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }

  fs.readFile(path.join(PUBLIC_DIR, asset.file), (error, content) => {
    if (error) {
      sendJson(response, 500, { error: 'Could not load dashboard asset' });
      return;
    }
    response.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-cache' });
    response.end(content);
  });
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16 * 1024) reject(new Error('Request body too large'));
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

async function collectNow() {
  const collection = await collectAll();
  const result = runPipeline({ records: collection.records, persist: true });
  current = loadSnapshot();

  return {
    ok: true,
    collected: collection.records.length,
    addedAlerts: result.addedAlerts,
    sources: collection.sourceResults,
    errors: collection.errors,
    totalEvents: current.events.length,
    totalAlerts: current.alerts.length
  };
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (request.method === 'GET' && pathname === '/api/health') {
      sendJson(response, 200, { status: 'ok', service: 'mini-soc-lab' });
      return;
    }

    if (request.method === 'GET' && pathname === '/api/alerts') {
      sendJson(response, 200, current.store.listAlerts());
      return;
    }

    if (request.method === 'GET' && pathname === '/api/events') {
      const limit = Math.min(Number(url.searchParams.get('limit')) || 200, 1000);
      sendJson(response, 200, current.store.listEvents(limit));
      return;
    }

    if (request.method === 'GET' && pathname === '/api/summary') {
      const severities = { low: 0, medium: 0, high: 0, critical: 0 };
      for (const alert of current.alerts) {
        if (Object.prototype.hasOwnProperty.call(severities, alert.severity)) {
          severities[alert.severity] += 1;
        }
      }
      sendJson(response, 200, {
        events: current.events.length,
        alerts: current.alerts.length,
        rules: loadRules().length,
        bySeverity: severities
      });
      return;
    }

    if (request.method === 'GET' && pathname === '/api/sources') {
      sendJson(response, 200, summarizeSources(loadSources()));
      return;
    }

    if (request.method === 'POST' && pathname === '/api/collect') {
      await readBody(request);
      sendJson(response, 200, await collectNow());
      return;
    }

    if (request.method === 'POST' && pathname === '/api/demo/run') {
      await readBody(request);
      const { generateEvents } = require('./simulator');
      const result = runPipeline({ records: generateEvents(), persist: false });
      sendJson(response, 200, {
        ok: true,
        smokeTest: true,
        events: result.addedEvents,
        alerts: result.addedAlerts
      });
      return;
    }

    if (request.method === 'GET') {
      sendStatic(response, pathname);
      return;
    }

    sendJson(response, 405, { error: 'Method not allowed' });
  } catch (error) {
    sendJson(response, 500, { error: error.message || 'Internal error' });
  }
}

const server = http.createServer(handleRequest);

if (require.main === module) {
  (async () => {
    try {
      if (AUTO_COLLECT) {
        const result = await collectNow();
        if (result.errors.length) console.warn(`Collection warnings: ${result.errors.join(' | ')}`);
      }
    } catch (error) {
      console.warn(`Initial collection skipped: ${error.message}`);
    }

    server.listen(PORT, () => {
      console.log(`Mini SOC lab running at http://localhost:${PORT}`);
      console.log(`${current.events.length} events loaded, ${current.alerts.length} alerts raised.`);
      console.log('Sources are configured in config/sources.json.');
    });
  })();
}

module.exports = { collectNow, handleRequest, server };
