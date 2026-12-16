'use strict';

const path = require('path');
const { DetectionEngine, loadRules } = require('../src/detection-engine');

const VALID_SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);

function validateRule(rule, seenIds) {
  const problems = [];
  const required = ['id', 'title', 'description', 'severity', 'logsource', 'detection', 'tests'];

  for (const field of required) {
    if (rule[field] === undefined) problems.push(`missing ${field}`);
  }
  if (seenIds.has(rule.id)) problems.push('duplicate id');
  seenIds.add(rule.id);
  if (rule.severity && !VALID_SEVERITIES.has(rule.severity)) problems.push(`invalid severity: ${rule.severity}`);

  const detection = rule.detection || {};
  if (!['match', 'threshold'].includes(detection.type)) {
    problems.push(`invalid detection type: ${detection.type}`);
  }
  if (!detection.match) problems.push('missing detection.match');
  if (detection.type === 'threshold') {
    if (!Array.isArray(detection.groupBy) || detection.groupBy.length === 0) problems.push('threshold needs groupBy');
    if (!Number.isInteger(detection.count) || detection.count < 1) problems.push('threshold needs count >= 1');
    if (!Number.isInteger(detection.withinSeconds) || detection.withinSeconds < 1) problems.push('threshold needs withinSeconds >= 1');
  }

  if (!Array.isArray(rule.tests) || rule.tests.length === 0) {
    problems.push('needs at least one test');
    return problems;
  }

  rule.tests.forEach((test, index) => {
    if (!Array.isArray(test.events)) {
      problems.push(`test ${index + 1}: events must be an array`);
      return;
    }
    if (typeof test.expected !== 'boolean') {
      problems.push(`test ${index + 1}: expected must be a boolean`);
    }

    const engine = new DetectionEngine([rule]);
    const alerts = engine.evaluateAll(test.events);
    const actual = alerts.length > 0;
    if (actual !== test.expected) {
      problems.push(`test ${index + 1} (${test.name || 'unnamed'}): expected ${test.expected}, got ${actual}`);
    }
  });

  return problems;
}

function main() {
  const rulesPath = path.join(__dirname, '..', 'rules');
  const rules = loadRules(rulesPath);
  const seenIds = new Set();
  let failures = 0;

  if (rules.length === 0) {
    console.error('No rules found in /rules.');
    process.exitCode = 1;
    return;
  }

  for (const rule of rules) {
    const problems = validateRule(rule, seenIds);
    if (problems.length) {
      failures += problems.length;
      console.error(`${rule.id || '<unnamed>'}:`);
      for (const problem of problems) console.error(`  - ${problem}`);
    } else {
      console.log(`${rule.id}: ok (${rule.tests.length} self-tests)`);
    }
  }

  if (failures) {
    console.error(`\n${failures} rule problem(s) found.`);
    process.exitCode = 1;
  } else {
    console.log(`\n${rules.length} rules validated.`);
  }
}

if (require.main === module) main();

module.exports = { validateRule };
