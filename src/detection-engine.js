'use strict';

const fs = require('fs');
const path = require('path');

function getField(event, fieldPath) {
  if (!fieldPath) return undefined;
  return String(fieldPath)
    .split('.')
    .reduce((value, part) => {
      if (value === null || typeof value !== 'object') return undefined;
      if (!Object.prototype.hasOwnProperty.call(value, part)) return undefined;
      return value[part];
    }, event);
}

function compareClause(actual, clause) {
  const expected = clause.value !== undefined ? clause.value : clause.equals;

  if (Object.prototype.hasOwnProperty.call(clause, 'equals')) {
    return actual === clause.equals;
  }
  if (Object.prototype.hasOwnProperty.call(clause, 'in')) {
    return Array.isArray(clause.in) && clause.in.includes(actual);
  }
  if (Object.prototype.hasOwnProperty.call(clause, 'contains')) {
    if (Array.isArray(actual)) return actual.includes(clause.contains);
    return typeof actual === 'string' && actual.includes(clause.contains);
  }
  if (Object.prototype.hasOwnProperty.call(clause, 'gte')) {
    return typeof actual === 'number' && actual >= clause.gte;
  }
  if (Object.prototype.hasOwnProperty.call(clause, 'lte')) {
    return typeof actual === 'number' && actual <= clause.lte;
  }
  return expected !== undefined && actual === expected;
}

function matchesExpression(event, expression) {
  if (!expression) return true;
  if (Array.isArray(expression)) {
    return expression.every((clause) => matchesExpression(event, clause));
  }
  if (Object.prototype.hasOwnProperty.call(expression, 'field')) {
    return compareClause(getField(event, expression.field), expression);
  }

  const all = expression.all || [];
  const any = expression.any || [];
  const allMatch = all.every((clause) => matchesExpression(event, clause));
  const anyMatch = any.length === 0 || any.some((clause) => matchesExpression(event, clause));
  return allMatch && anyMatch;
}

function groupValues(event, fields) {
  return fields.map((field) => {
    const value = getField(event, field);
    return value === undefined || value === null ? '' : String(value);
  });
}

function groupLabel(fields, values) {
  if (values.every((value) => value === '')) return 'unknown';
  return fields.map((field, index) => `${field}=${values[index] || '-'}`).join(', ');
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'unknown';
}

class DetectionEngine {
  constructor(rules = []) {
    this.rules = rules;
    this.thresholdState = new Map();
    this.emitted = new Set();
  }

  evaluate(event) {
    const alerts = [];
    for (const rule of this.rules) {
      const detection = rule.detection || {};
      if (detection.type === 'threshold') {
        alerts.push(...this.evaluateThreshold(rule, event, detection));
      } else {
        alerts.push(...this.evaluateMatch(rule, event, detection.match));
      }
    }
    return alerts;
  }

  evaluateAll(events) {
    return events.flatMap((event) => this.evaluate(event));
  }

  evaluateMatch(rule, event, expression) {
    if (!matchesExpression(event, expression)) return [];

    const id = `${rule.id}-${slug(event.id || `${event.timestamp}-${event.source}`)}`;
    if (this.emitted.has(id)) return [];
    this.emitted.add(id);

    return [{
      id,
      ruleId: rule.id,
      title: rule.title,
      description: rule.description,
      severity: rule.severity,
      mitre: rule.mitre || [],
      timestamp: event.timestamp,
      eventCount: 1,
      group: 'single event',
      summary: `${rule.title} matched ${event.id || 'an event'} from ${event.source}.`,
      evidence: [event.id].filter(Boolean)
    }];
  }

  evaluateThreshold(rule, event, detection) {
    if (!matchesExpression(event, detection.match)) return [];

    const fields = detection.groupBy || [];
    const values = groupValues(event, fields);
    const stateKey = `${rule.id}|${values.join('|')}`;
    const state = this.thresholdState.get(stateKey) || { events: [] };
    const now = Date.parse(event.timestamp) || 0;
    const windowMs = (detection.withinSeconds || 300) * 1000;

    state.events.push({ timestampMs: now, id: event.id });
    state.events = state.events.filter((item) => now - item.timestampMs <= windowMs);
    this.thresholdState.set(stateKey, state);

    if (state.events.length < (detection.count || 1)) return [];

    const earliest = Math.min(...state.events.map((item) => item.timestampMs));
    const bucket = Math.floor(earliest / windowMs);
    const alertKey = `${stateKey}|${bucket}`;
    if (this.emitted.has(alertKey)) return [];
    this.emitted.add(alertKey);

    return [{
      id: `${slug(rule.id)}-${slug(values.join('-'))}-${bucket}`,
      ruleId: rule.id,
      title: rule.title,
      description: rule.description,
      severity: rule.severity,
      mitre: rule.mitre || [],
      timestamp: event.timestamp,
      eventCount: state.events.length,
      group: groupLabel(fields, values),
      summary: `${state.events.length} matching events in ${detection.withinSeconds || 300} seconds (${groupLabel(fields, values)}).`,
      evidence: state.events.map((item) => item.id).filter(Boolean)
    }];
  }
}

function loadRules(rulesDir = path.join(__dirname, '..', 'rules')) {
  return fs.readdirSync(rulesDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(fs.readFileSync(path.join(rulesDir, file), 'utf8')));
}

module.exports = {
  DetectionEngine,
  compareClause,
  getField,
  loadRules,
  matchesExpression
};
