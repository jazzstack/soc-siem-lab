'use strict';

const { DetectionEngine, loadRules } = require('./detection-engine');
const { appendJsonLines, loadSnapshot } = require('./file-store');
const { normalizeEvents } = require('./normalizer');

function runPipeline({ rules = loadRules(), records = [], persist = false } = {}) {
  const events = normalizeEvents(records);
  const engine = new DetectionEngine(rules);
  const alerts = engine.evaluateAll(events);

  if (persist) {
    appendJsonLines('events.jsonl', events);
    appendJsonLines('alerts.jsonl', alerts);
  }

  const snapshot = loadSnapshot();
  return {
    store: snapshot.store,
    events,
    alerts,
    addedEvents: events.length,
    addedAlerts: alerts.length,
    snapshotEvents: snapshot.events.length,
    snapshotAlerts: snapshot.alerts.length
  };
}

module.exports = { runPipeline };
