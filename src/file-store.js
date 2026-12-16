'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data');
const MAX_RECORDS = 2000;

function dataDir() {
  return process.env.SOC_DATA_DIR || DEFAULT_DATA_DIR;
}

function filePath(name) {
  return path.join(dataDir(), name);
}

function ensureDataDir() {
  fs.mkdirSync(dataDir(), { recursive: true });
}

function readJsonLines(name) {
  const file = filePath(name);
  if (!fs.existsSync(file)) return [];

  return fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
}

function appendJsonLines(name, records) {
  if (!records.length) return 0;

  ensureDataDir();
  fs.appendFileSync(
    filePath(name),
    `${records.map((record) => JSON.stringify(record)).join('\n')}\n`,
    'utf8'
  );
  return records.length;
}

function writeJson(name, value) {
  ensureDataDir();
  fs.writeFileSync(filePath(name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function readJson(name, fallback) {
  const file = filePath(name);
  if (!fs.existsSync(file)) return fallback;

  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function loadSnapshot(limit = MAX_RECORDS) {
  const events = readJsonLines('events.jsonl').slice(-limit).reverse();
  const alerts = readJsonLines('alerts.jsonl').slice(-limit).reverse();

  return {
    events,
    alerts,
    store: {
      listEvents: (maximum = limit) => events.slice(0, Math.min(maximum, limit)),
      listAlerts: () => alerts
    }
  };
}

module.exports = {
  MAX_RECORDS,
  appendJsonLines,
  dataDir,
  filePath,
  loadSnapshot,
  readJson,
  readJsonLines,
  writeJson
};
