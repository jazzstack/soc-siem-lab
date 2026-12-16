'use strict';

const { runPipeline } = require('../src/pipeline');
const { generateEvents } = require('../src/simulator');

function short(value, max = 72) {
  const text = String(value || '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function main() {
  const { events, alerts } = runPipeline({ records: generateEvents(), persist: false });

  console.log('Mini SOC lab smoke test');
  console.log('=======================');
  console.log(`Normalized events: ${events.length}`);
  console.log(`Alerts raised:     ${alerts.length}`);
  console.log('');

  if (alerts.length === 0) {
    console.log('No alerts were raised. Check the rules in /rules.');
    return;
  }

  for (const alert of alerts) {
    console.log(`[${alert.severity.toUpperCase()}] ${alert.title}`);
    console.log(`  id:      ${alert.id}`);
    console.log(`  rule:    ${alert.ruleId}`);
    console.log(`  time:    ${alert.timestamp}`);
    console.log(`  group:   ${alert.group}`);
    console.log(`  events:  ${alert.eventCount} (${alert.evidence.join(', ')})`);
    if (alert.mitre.length) console.log(`  ATT&CK:  ${alert.mitre.join(', ')}`);
    console.log('');
  }

  const latest = [...events].slice(0, 5);
  console.log('Most recent events');
  console.log('------------------');
  for (const event of latest) {
    console.log(`${event.id}  ${event.timestamp}  ${event.source.padEnd(14)}  ${short(event.event.action)}`);
  }
}

main();
