'use strict';

const { AlertStore } = require('./alert-store');
const { DetectionEngine, loadRules } = require('./detection-engine');
const { normalizeEvents } = require('./normalizer');
const { generateEvents } = require('./simulator');

function runPipeline({ rules = loadRules(), records = generateEvents() } = {}) {
  const store = new AlertStore();
  const events = normalizeEvents(records);
  const engine = new DetectionEngine(rules);

  store.addEvents(events);
  store.addAlerts(engine.evaluateAll(events));

  return { store, events, alerts: store.listAlerts() };
}

module.exports = { runPipeline };
