# Simulation tests

Adds AI-driven simulation tests to an ACXD application from `tests.json`,
without running them. ACXD simulation tests are Amazon Connect test cases, so
this example uses `@aws-sdk/client-connect` instead of the ACXD SDK.

## Prerequisites

- A deployed ACXD application
- AWS credentials allowing `connect:ListTestCases`, `connect:DescribeTestCase`
  and `connect:CreateTestCase`
- `AWS_REGION` and `CONNECT_INSTANCE_ID` set in `.env`

## Usage

1. In ACXD, open your application, then **Test**, **AI driven simulations**,
   **New test case**. Configure the session settings and save it as `template`.
2. Edit `tests.json`. The values in it are made up.
3. From `example-scripts/`:

```bash
npm install
npm run tests:add -- template
```

Tests whose names already exist are skipped. `context`, if set, replaces all of
the template's context variables.

Run the tests from the application's **Test** tab. Runs may incur charges and
can trigger real actions, so use a test deployment.
