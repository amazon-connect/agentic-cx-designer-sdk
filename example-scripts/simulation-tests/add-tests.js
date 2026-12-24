'use strict';

// Adds AI-driven simulation tests for an ACXD application. It never runs them.
//   node simulation-tests/add-tests.js list
//   node simulation-tests/add-tests.js add "<template name>"
const fs = require('fs');
const path = require('path');
const { ConnectClient, ListTestCasesCommand, DescribeTestCaseCommand, CreateTestCaseCommand } = require('@aws-sdk/client-connect');

// Same .env location as the other examples; real environment variables win.
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const [, key, value] = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/) ?? [];
    if (key && value && process.env[key] === undefined) process.env[key] = value;
  }
}

const { AWS_REGION, CONNECT_INSTANCE_ID: InstanceId, APPLICATION_ID } = process.env;
if (!AWS_REGION || !InstanceId) throw new Error('Set AWS_REGION and CONNECT_INSTANCE_ID in .env');
const connect = new ConnectClient({ region: AWS_REGION });

async function listTests() {
  const all = [];
  let NextToken;
  do {
    const page = await connect.send(new ListTestCasesCommand({ InstanceId, NextToken }));
    all.push(...(page.TestCaseSummaryList ?? []));
    NextToken = page.NextToken;
  } while (NextToken);
  return all;
}

async function add(templateName) {
  const existing = await listTests();
  const matches = existing.filter((t) => t.Name === templateName);
  if (matches.length !== 1) throw new Error(`Found ${matches.length} test cases named "${templateName}"; need exactly 1`);

  const { TestCase: template } = await connect.send(new DescribeTestCaseCommand({ InstanceId, TestCaseId: matches[0].Id }));
  const base = template.SyntheticCustomerConfiguration;
  if (!base?.Enabled) throw new Error('The template is not an AI-driven simulation');
  if (APPLICATION_ID && !JSON.stringify(template).includes(APPLICATION_ID)) {
    console.warn('Warning: APPLICATION_ID was not found in the template. Check it tests the right application.');
  }
  const Tags = Object.fromEntries(Object.entries(template.Tags ?? {}).filter(([k]) => !k.startsWith('aws:')));
  const names = new Set(existing.map((t) => t.Name));

  for (const test of JSON.parse(fs.readFileSync(path.join(__dirname, 'tests.json'), 'utf8'))) {
    if (names.has(test.name)) { console.log(`skip (already exists): ${test.name}`); continue; }
    const persona = { ...base.Persona, Name: test.persona, DomainKnowledge: test.knows };
    if (test.emotion) persona.EmotionalState = test.emotion;
    if (test.cooperativeness) persona.Cooperativeness = test.cooperativeness;
    // "context" replaces the template's context variables; without it they are copied.
    let initializationData = template.InitializationData;
    if (test.context) {
      const data = JSON.parse(initializationData ?? '{}');
      const attributes = Object.fromEntries(Object.entries(data.Attributes ?? {}).filter(([k]) => !/^ContextVariable(Key|Value)\d+$/.test(k)));
      Object.entries(test.context).forEach(([key, value], i) => {
        attributes[`ContextVariableKey${i + 1}`] = key;
        attributes[`ContextVariableValue${i + 1}`] = String(value);
      });
      initializationData = JSON.stringify({ ...data, Attributes: attributes });
    }
    const scenario = {
      Name: test.name,
      Goal: test.goal,
      ExpectedOutcome: test.expectedOutcome,
      InitialQuery: test.firstMessage,
      KnownInputs: Object.entries(test.inputs ?? {}).map(([InputName, InputValue]) => ({ InputName, InputValue })),
      StopConditions: { MaxTurns: test.maxTurns ?? 10 },
    };
    // The content's Metadata repeats these values, so update it too.
    const content = JSON.parse(template.Content);
    if (content.Metadata) Object.assign(content.Metadata, { name: test.name, description: test.goal.slice(0, 250), initializationData, persona, scenario });

    await connect.send(new CreateTestCaseCommand({
      InstanceId,
      Name: test.name,
      Description: test.goal.slice(0, 250),
      Content: JSON.stringify(content),
      EntryPoint: template.EntryPoint,
      InitializationData: initializationData,
      Tags: Object.keys(Tags).length ? Tags : undefined,
      SyntheticCustomerConfiguration: {
        Enabled: true,
        Persona: persona,
        Scenario: scenario,
      },
      Status: 'PUBLISHED',
    }));
    console.log(`added: ${test.name}`);
  }
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'list') console.table((await listTests()).map(({ Name, Status }) => ({ Name, Status })));
  else if (cmd === 'add' && arg) await add(arg);
  else throw new Error('Usage: add-tests.js list | add "<template name>"');
}

main().catch((e) => { console.error(`${e.name}: ${e.message}`); process.exit(1); });
