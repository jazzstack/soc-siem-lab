'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { dataDir, filePath, readJson, writeJson } = require('./file-store');

const DEFAULT_CONFIG = path.join(__dirname, '..', 'config', 'sources.json');

function loadSources(configPath = process.env.SOC_SOURCES_PATH || DEFAULT_CONFIG) {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!Array.isArray(config.sources)) throw new Error('Source config needs a sources array');
  return config.sources;
}

function summarizeSources(sources) {
  return sources.map((source) => ({
    id: source.id,
    type: source.type,
    enabled: source.enabled !== false,
    path: source.path || null,
    channel: source.channel || null,
    note: source.note || ''
  }));
}

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 20);
}

function parseSyslogTime(line) {
  const match = String(line).match(/^([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})/);
  if (!match) return new Date().toISOString();

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months.indexOf(match[1]);
  if (month < 0) return new Date().toISOString();

  let year = new Date().getUTCFullYear();
  const parsed = new Date(Date.UTC(year, month, Number(match[2]), ...match[3].split(':').map(Number)));
  if (parsed.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
    parsed.setUTCFullYear(year - 1);
  }
  return parsed.toISOString();
}

function collectFile(source, state) {
  const configuredPath = source.path || '';
  const file = path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(process.cwd(), configuredPath);
  if (!fs.existsSync(file)) {
    return { records: [], note: `not found: ${configuredPath}` };
  }

  const info = fs.statSync(file);
  const identity = `${info.dev || ''}:${info.ino || ''}`;
  const previous = state[source.id] || {};
  let offset = previous.identity === identity && previous.size <= info.size ? previous.offset || 0 : 0;

  const content = fs.readFileSync(file, 'utf8');
  if (content.length < offset) offset = 0;

  const records = [];
  let cursor = offset;
  for (const line of content.slice(offset).split(/\r?\n/)) {
    const lineStart = cursor;
    cursor += Buffer.byteLength(line, 'utf8') + 1;
    if (!line.trim()) continue;

    const id = `${source.id}-${hash(`${identity}|${lineStart}|${line}`)}`;
    if (previous.ids && previous.ids.includes(id)) continue;

    if (source.type === 'file-jsonl') {
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        continue;
      }
      if (!parsed || typeof parsed !== 'object') continue;

      records.push({
        ...parsed,
        id: parsed.id || id,
        timestamp: parsed.timestamp || parseSyslogTime(line),
        source: parsed.source || source.source || 'jsonl',
        tags: parsed.tags || source.tags || [],
        raw: parsed.raw !== undefined ? parsed.raw : line
      });
    } else {
      records.push({
        id,
        timestamp: parseSyslogTime(line),
        source: source.source || 'linux-auth',
        tags: source.tags || [],
        raw: line
      });
    }
  }

  state[source.id] = {
    identity,
    size: info.size,
    offset: Buffer.byteLength(content, 'utf8'),
    ids: records.map((record) => record.id).slice(-100)
  };

  return { records, note: null };
}

function xmlText(raw, tag) {
  const match = String(raw).match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`));
  return match ? decodeXml(match[1]).trim() : '';
}

function decodeXml(value) {
  return String(value)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseWindowsEvents(output, source) {
  const blocks = String(output).match(/<Event[\s\S]*?<\/Event>/g) || [];

  return blocks.map((raw) => {
    const eventId = xmlText(raw, 'EventID') || xmlText(raw, 'EventID ');
    const recordId = xmlText(raw, 'EventRecordID');
    const timestamp = xmlText(raw, 'SystemTime');

    return {
      id: `${source.id}-${recordId || hash(raw)}`,
      timestamp: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString(),
      source: source.source || 'windows-eventlog',
      channel: source.channel,
      tags: source.tags || [],
      eventId: Number(eventId) || 0,
      raw: raw.replace(/\s+/g, ' ').trim()
    };
  });
}

function runWevtutil(source) {
  return new Promise((resolve, reject) => {
    const args = [
      'qe',
      source.channel,
      `/q:${source.query || '*'}`,
      '/f:xml',
      `/c:${Math.min(Number(source.maxEvents) || 100, 500)}`,
      '/rd:true'
    ];
    execFile('wevtutil', args, { maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (error, stdout) => {
      if (error) reject(error);
      else resolve(stdout);
    });
  });
}

async function collectWindows(source, state) {
  if (process.platform !== 'win32') {
    return { records: [], note: 'skipped: Windows Event Log requires Windows' };
  }

  let output;
  try {
    output = await runWevtutil(source);
  } catch (error) {
    return { records: [], note: `wevtutil failed: ${error.message}` };
  }

  const previousIds = new Set(state[source.id]?.ids || []);
  const records = parseWindowsEvents(output, source).filter((record) => !previousIds.has(record.id));
  state[source.id] = {
    ids: [...previousIds, ...records.map((record) => record.id)].slice(-500)
  };

  return { records, note: null };
}

async function collectAll(options = {}) {
  const configPath = options.configPath || process.env.SOC_SOURCES_PATH || DEFAULT_CONFIG;
  const statePath = options.statePath || filePath('collector-state.json');
  const sources = options.sources || loadSources(configPath);
  const state = options.state || readJson('collector-state.json', {});
  const records = [];
  const errors = [];
  const sourceResults = [];

  for (const source of sources) {
    if (source.enabled === false) {
      sourceResults.push({ id: source.id, status: 'disabled', collected: 0 });
      continue;
    }

    try {
      const result = source.type === 'windows-eventlog'
        ? await collectWindows(source, state)
        : collectFile(source, state);

      records.push(...result.records);
      sourceResults.push({
        id: source.id,
        status: result.note ? 'unavailable' : 'ok',
        collected: result.records.length,
        note: result.note
      });
      if (result.note) errors.push(`${source.id}: ${result.note}`);
    } catch (error) {
      errors.push(`${source.id}: ${error.message}`);
      sourceResults.push({ id: source.id, status: 'error', collected: 0, note: error.message });
    }
  }

  if (!options.skipStateWrite) writeJson('collector-state.json', state);

  return { records, sources: summarizeSources(sources), sourceResults, errors, statePath };
}

module.exports = {
  collectAll,
  collectFile,
  collectWindows,
  loadSources,
  parseSyslogTime,
  parseWindowsEvents,
  summarizeSources
};
