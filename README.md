# Agentic CX Designer SDK

TypeScript SDK client for Amazon Connect Agentic CX Designer — provides programmatic access to workspace 
resources including applications, flows, knowledge bases, guardrails, and more.

## Installation

```bash
npm install amazon-connect-acxd-sdk
```

## Usage

```javascript
import { AgenticCXDesignerClient, ListApplicationsCommand } from "amazon-connect-acxd-sdk";

const client = new AgenticCXDesignerClient({
  region: "us-west-2",
  apiKey: "REPLACE_WITH_API_KEY",
  workspaceId: "REPLACE_WITH_WORKSPACE_ID", // required for workspace-scoped operations
});

const response = await client.send(new ListApplicationsCommand({}));
console.log(response.items);
```

## Examples

### Getting an API key

The SDK authenticates with an API key that belongs to a **programmatic user** (a
machine identity). The first programmatic user must be created from the UI — you
can't call the SDK until you have a key. Once you have one, you can manage further
programmatic users programmatically (see [Managing programmatic users](#managing-programmatic-users)).

1. In Agentic CX Designer Studio, go to **Admin Hub → Programmatic Users** (account
   administrator access required).
2. **Create Programmatic User** — give it a name and assign a role via `roleConfig`
   (an account-level role for full access, or workspace-scoped roles).
3. Select the user and **Generate API Key**. Copy it immediately — the key
   (`acxd_live_<prefix>.<secret>`) is shown only once and can't be retrieved later.
   You can have up to 2 keys per user.

### Creating a client

Pass your API key directly to the client constructor. `workspaceId` is required for
**workspace-scoped** operations (applications, flows, secrets, …) and is not needed
for **account-level** operations (managing programmatic users, workspaces). The
examples below share this `client`:

```javascript
import { AgenticCXDesignerClient } from "amazon-connect-acxd-sdk";

const client = new AgenticCXDesignerClient({
  region: "us-west-2",
  apiKey: process.env.ACXD_API_KEY,
  workspaceId: process.env.ACXD_WORKSPACE_ID, // omit for account-level operations
});
```

The API key is just a credential — it carries no permissions itself. Permissions are
resolved at request time from the programmatic user's assigned role, so role changes
in Admin Hub take effect immediately.

To build a custom role, see [which permission each operation needs](docs/role-permissions.md).

### Managing programmatic users

Once you have a key, you can create and manage additional programmatic users via the
SDK. These are **account-level** operations, so `workspaceId` is not required. Only
account administrators can perform them. A `roleConfig` determines each user's access
— either an account-level role (full access across all workspaces) or workspace-scoped
roles.

```javascript
import { CreateProgrammaticUserCommand } from "amazon-connect-acxd-sdk";

// Account-level administrator — full access across all workspaces.
const admin = await client.send(
  new CreateProgrammaticUserCommand({
    name: "ci-deploy-bot",
    roleConfig: { accountRole: "administrator" },
  })
);
console.log(admin.userId);

// Or scope access per workspace, using a predefined role or a custom role ID.
const scoped = await client.send(
  new CreateProgrammaticUserCommand({
    name: "support-readonly-bot",
    roleConfig: {
      workspaceRoles: [
        { workspaceId: "REPLACE_WITH_WORKSPACE_ID", role: "readOnly" },
        { workspaceId: "REPLACE_WITH_OTHER_WORKSPACE_ID", roleId: "REPLACE_WITH_CUSTOM_ROLE_ID" },
      ],
    },
  })
);
```

Generate an API key for the new user in Admin Hub (max 2 per user); the key is shown
only once.

### Applications

Applications are the top-level container for flows, builds, and deployments.

```javascript
import {
  ListApplicationsCommand,
  CreateApplicationCommand,
  GetApplicationCommand,
  UpdateApplicationCommand,
  DeleteApplicationCommand,
} from "amazon-connect-acxd-sdk";

// List
const { items } = await client.send(new ListApplicationsCommand({ maxResults: 20 }));

// Create — name, flows, and settings are required.
const created = await client.send(
  new CreateApplicationCommand({
    name: "My Support Bot",
    description: "Handles customer support inquiries",
    flows: [{ flowId: "MainFlow" }],
    settings: {
      languageCode: "en-US",
      languageCodes: ["en-US"],
      conversationTTL: 5,
    },
    metadata: { path: "/production", tags: ["support"] },
  })
);
const applicationId = created.applicationId;

// Get
const app = await client.send(
  new GetApplicationCommand({ applicationIdentifier: applicationId })
);

// Update — send only the fields you want to change.
await client.send(
  new UpdateApplicationCommand({
    applicationIdentifier: applicationId,
    description: "Handles support and billing inquiries",
  })
);

// Delete
await client.send(
  new DeleteApplicationCommand({ applicationIdentifier: applicationId })
);
```

### Flows

Flows define conversational logic as a graph of typed nodes.

```javascript
import {
  ListFlowsCommand,
  CreateFlowCommand,
  GetFlowCommand,
  UpdateFlowCommand,
  DeleteFlowCommand,
} from "amazon-connect-acxd-sdk";

// List
const { items } = await client.send(new ListFlowsCommand({ maxResults: 20 }));

// Create — flowId, utterances, description, and nodes are required.
await client.send(
  new CreateFlowCommand({
    flowId: "MainFlow",
    description: "Primary support flow",
    aiDescription: "Handles customer support inquiries about orders and returns",
    mainLanguageCode: "en-US",
    utterances: [{ text: "I need help with my order" }, { text: "order status" }],
    nodes: {
      "11111111-1111-4111-8111-111111111111": {
        nodeId: "11111111-1111-4111-8111-111111111111",
        type: "start",
        childNodes: [{ nodeId: "22222222-2222-4222-8222-222222222222" }],
      },
      "22222222-2222-4222-8222-222222222222": {
        nodeId: "22222222-2222-4222-8222-222222222222",
        type: "basic",
        messages: [{ type: "text", body: "How can I help you today?" }],
        childNodes: [],
      },
    },
    metadata: { path: "/support", tags: ["production"] },
  })
);

// Get a single flow, including all its nodes.
const flow = await client.send(
  new GetFlowCommand({ flowIdentifier: "MainFlow" })
);

// Update — send only the fields you want to change.
await client.send(
  new UpdateFlowCommand({
    flowIdentifier: "MainFlow",
    description: "Primary support and returns flow",
  })
);

// Delete
await client.send(new DeleteFlowCommand({ flowIdentifier: "MainFlow" }));
```

### Paginating list results

List operations return a `nextToken` when more results are available. Pass it back
to fetch the next page; iterate until it is absent.

```javascript
import { ListApplicationsCommand } from "amazon-connect-acxd-sdk";

async function listAllApplications() {
  const all = [];
  let nextToken;

  do {
    const page = await client.send(
      new ListApplicationsCommand({ maxResults: 50, nextToken })
    );
    all.push(...page.items);
    nextToken = page.nextToken;
  } while (nextToken);

  return all;
}
```

### Handling errors

Operations throw typed exceptions you can branch on by `name`.

```javascript
import { GetApplicationCommand } from "amazon-connect-acxd-sdk";

try {
  const app = await client.send(
    new GetApplicationCommand({ applicationIdentifier: "00000000-0000-4000-8000-000000000000" })
  );
} catch (err) {
  switch (err.name) {
    case "ResourceNotFoundException":
      // 404 — the application does not exist.
      break;
    case "ValidationException":
      // 400 — check err.fieldList for per-field details.
      break;
    case "ThrottlingException":
      // 429 — retry with backoff.
      break;
    default:
      throw err;
  }
}
```

### Copying resources between workspaces

Most ids survive a move to another workspace untouched: flows, slot types, data
requests, modalities and context variables are keyed by a name you chose. Knowledge
bases and guardrails are not — the backend assigns those — and they are referenced
from places as deep as a flow node's `metadata.knowledgeBase.knowledgeBaseId` or an
application's `settings.defaultFlows`.

`remapIds` substitutes the new ids into the payloads that still carry the old ones, so
you don't have to know every place a reference can appear.

```javascript
import {
  CreateApplicationCommand,
  CreateFlowCommand,
  CreateKnowledgeBaseCommand,
  remapIds,
} from "amazon-connect-acxd-sdk";

// Keyed by the id each resource was exported with.
const idMap = {};

for (const knowledgeBase of knowledgeBases) {
  const created = await client.send(new CreateKnowledgeBaseCommand(knowledgeBase));
  idMap[knowledgeBase.knowledgeBaseId] = created.knowledgeBaseId;
}

// Anything that might name a knowledge base goes through `remapIds` first.
for (const flow of flows) {
  await client.send(new CreateFlowCommand(remapIds(flow, idMap)));
}

await client.send(new CreateApplicationCommand(remapIds(application, idMap)));
```

Ids are matched as whole strings, which is safe for the server-assigned UUIDs this is
meant for. Don't use it to rename a resource keyed by a human-chosen name — `"Main"`
would be rewritten inside any text that happens to contain it.

### Exporting and importing a bundle

`exportBundle` takes one or more resources and everything reachable from them;
`importBundle` creates the lot in another workspace, in dependency order, remapping the
ids the backend assigns on the way. The format is the one Agentic CX Designer Studio
reads and writes, so a bundle moves between the two.

```javascript
import { exportBundle, importBundle } from "amazon-connect-acxd-sdk";

const bundle = await exportBundle(source, {
  resourceType: "applications",
  resourceId: applicationId,
});

const { idMap, created } = await importBundle(target, bundle);
```

Several resources come back as **one** bundle rather than one bundle each:

```javascript
const bundle = await exportBundle(source, [
  { resourceType: "flows", resourceId: "MainFlow" },
  { resourceType: "flows", resourceId: "Billing" },
]);
```

That matters when the selection overlaps, which is the usual case. A slot type both
flows use is carried once and created once. Exported as separate bundles it appears in
each of them, and importing the second fails on creating a slot type that already
exists — leaving the workspace half-populated, since `importBundle` does not roll back.

The dependency set is computed by the service from its resource graph rather than from
reading the resource's own settings, so something several hops away — a slot type used by
a flow that another flow redirects to — comes along too.

Some resources are named but not carried, and land in `bundle.unsupported` with a reason:
a secret, because its value is never returned by the API; a handoff target or a live sync
script reached from an application, because an application and a script are carried only
when asked for by name. Select them alongside it and they come too. Read `unsupported`
and tell whoever imports the bundle what they still have to set up by hand.

A bundle records no distinction between what you asked for and what came along — an
importer creates every collection in dependency order, so it never needed one.

`importBundle` throws on the first failure and does not roll back — what it already
created stays. The `idMap` it returns is what you need to reconcile a partial run, so
keep it.

Exportable types are `applications`, `flows`, `slotTypes`, `dataRequests`,
`contextVariables`, `analyticsTags`, `liveSyncScripts`, `knowledgeBases`, `modalities`
and `guardrails`. One export may name up to 50 of them.

#### Exporting without the helper

The export itself is asynchronous: `ExportResource` starts it and returns a
`downloadId`, and `GetResourceExport` answers a `ConflictException` until the file is
ready, then a presigned URL. `exportBundle` is a wrapper around that loop — it polls
every 2 seconds for up to 10 minutes, both adjustable:

```javascript
const bundle = await exportBundle(
  source,
  { resourceType: "applications", resourceId: applicationId },
  { pollIntervalMs: 5_000, timeoutMs: 1_800_000 },
);
```

Drive it yourself if you would rather not hold a connection open for the duration:

```javascript
const { downloadId } = await client.send(
  new ExportResourceCommand({
    resources: [{ resourceType: "applications", resourceIdentifier: applicationId }],
  }),
);

// Later — ConflictException means it is still generating.
const { url } = await client.send(new GetResourceExportCommand({ downloadId }));
```

### Runnable example applications

If you want to start with a pre-wired, working setup, the [`example-scripts/`](example-scripts/) directory has ready-to-run blueprints that
stand up complete applications end-to-end. See the [example-scripts README](example-scripts/README.md) to get started.

## Architecture

This repository contains the [Smithy](https://smithy.io) model that defines the Agentic CX Designer API. The TypeScript SDK client is generated
from this model using [smithy-typescript-codegen](https://github.com/smithy-lang/smithy-typescript) and published to npm.

```
model/               <- Smithy model files (API source of truth)
smithy-build.json    <- Codegen configuration (TypeScript client + Maven deps)
.github/workflows/   <- CI: build, publish, CodeQL scanning
```

## Development

### Prerequisites

- [Smithy CLI](https://smithy.io/2.0/guides/smithy-cli/cli_installation.html) (1.72.0+)
- Node.js 22+
- Java 17+ (required by Smithy CLI)

### Generate and build the SDK locally

```bash
# Generate TypeScript client from Smithy model
smithy build

# Build the generated client
cd build/smithy/typescript-client/typescript-codegen
npm install
npm run build

# Test it
node -e "const sdk = require('.'); console.log(Object.keys(sdk).length, 'exports')"
```

### Endpoint resolution

The SDK resolves the service endpoint from the region:

| Configuration | Endpoint |
|---|---|
| `region: 'us-west-2'` | `https://api.acxd.connect.us-west-2.amazonaws.com` |

## Security

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for how to report security issues.

## License

This project is licensed under the Apache-2.0 License. See [LICENSE](LICENSE).
