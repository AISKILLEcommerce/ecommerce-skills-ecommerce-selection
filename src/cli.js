#!/usr/bin/env node

const path = require('path');
const { formatHumanReport, loadJson, rankScenario, writeJson } = require('./scoring');

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) {
      continue;
    }

    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }

    args[key] = next;
    index += 1;
  }

  return args;
}

function printHelp() {
  console.log(`
ecommerce-selection

Score ecommerce product candidates and rank a shortlist.

Usage:
  ecommerce-selection score --input ./examples/sample-candidates.json
  ecommerce-selection score --input ./examples/sample-candidates.json --top 2
  ecommerce-selection score --input ./examples/sample-candidates.json --json --write-report ./report.json

Options:
  --input          Required path to a scenario JSON file
  --top            Optional number of candidates to print
  --min-score      Optional minimum score filter
  --json           Print JSON instead of the human report
  --write-report   Optional path to write the JSON report
  --help           Show this help
`);
}

function runScore(args) {
  if (!args.input) {
    throw new Error('Missing required --input argument.');
  }

  const scenarioPath = path.resolve(args.input);
  const scenario = loadJson(scenarioPath);
  const report = rankScenario(scenario);

  if (args['write-report']) {
    writeJson(path.resolve(args['write-report']), report);
  }

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(formatHumanReport(report, {
    top: args.top,
    minScore: args['min-score']
  }));
}

function main() {
  const argv = process.argv.slice(2);
  const command = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'score';
  const args = parseArgs(command === 'score' ? argv.slice(1) : argv);

  if (args.help) {
    printHelp();
    return;
  }

  if (command === 'score') {
    runScore(args);
    return;
  }

  throw new Error(`Unsupported command: ${command}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
