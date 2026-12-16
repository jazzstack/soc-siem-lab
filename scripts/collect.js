'use strict';

const { collectAll } = require('../src/collector');
const { runPipeline } = require('../src/pipeline');

async function main() {
  const collection = await collectAll();
  const result = runPipeline({ records: collection.records, persist: true });

  console.log('Mini SOC collection');
  console.log('===================');
  console.log(`Records collected: ${collection.records.length}`);
  console.log(`Alerts raised:     ${result.addedAlerts}`);
  console.log('');

  for (const source of collection.sourceResults) {
    const status = source.status.padEnd(11);
    console.log(`${status}  ${source.id.padEnd(18)} ${source.collected} record(s)${source.note ? ` — ${source.note}` : ''}`);
  }

  if (collection.errors.length) {
    console.log('');
    console.log('Warnings:');
    for (const error of collection.errors) console.log(`  - ${error}`);
  }

  console.log('');
  console.log('Events and alerts were appended under data/. Enable sources in config/sources.json as needed.');
}

main().catch((error) => {
  console.error(`Collection failed: ${error.message}`);
  process.exitCode = 1;
});
