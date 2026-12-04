// Resource bundles: export a resource with everything it depends on, and import
// one into another workspace.
//
// Copied into the generated package's `src/` at build time alongside wrapper.ts
// and bundle-format.ts (see scripts/inject-wrapper.mjs). The `./index` and
// `./wrapper` imports resolve there, not here, so this file cannot be compiled
// from `overlay/` — the format logic it builds on lives in bundle-format.ts,
// which can.
import {
  CreateAnalyticsTagCommand,
  CreateApplicationCommand,
  CreateContextVariableCommand,
  CreateDataRequestCommand,
  CreateFlowCommand,
  CreateGuardrailCommand,
  CreateKnowledgeBaseArticleCommand,
  CreateKnowledgeBaseCommand,
  CreateLiveSyncScriptCommand,
  CreateModalityCommand,
  CreateSlotTypeCommand,
  ExportResourceCommand,
  GetResourceExportCommand,
} from "./index";
import type { MiddlewareStack } from "@smithy/types";
import type { AgenticCXDesignerClient } from "./wrapper";
import { remapIds } from "./wrapper";
import {
  assertReadable,
  restoreDropped,
  splitKnowledgeBaseEntry,
  toClientApplication,
  withoutAssigned,
  type BundleResourceType,
  type CarriedResourceType,
  type ResourceBundle,
} from "./bundle-format";

/** What an import created, keyed the way the bundle named it. */
export interface ImportOutcome {
  idMap: Record<string, string>;
  created: Partial<Record<BundleResourceType, Record<string, unknown>[]>>;
}

export interface ExportOptions {
  /** How long to keep polling before giving up. Default 10 minutes. */
  timeoutMs?: number;
  /** Gap between polls. Default 2 seconds. */
  pollIntervalMs?: number;
  /**
   * Idempotency token. Supply one to make this call safe to repeat: a retry
   * answers the export the first call started instead of running a second one.
   * The generated client fills one in per call if omitted, which does not
   * survive a process restart — pass your own if you resume work.
   */
  clientToken?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A resource to export, and everything it depends on. */
export interface ExportTarget {
  resourceType: CarriedResourceType;
  resourceId: string;
}

/**
 * Export one or more resources together with everything they depend on.
 *
 * The dependency set is computed by the service from its resource graph rather
 * than from reading each resource's own settings, so something several hops away
 * — a slot type used by a flow that another flow redirects to — is carried too.
 *
 * Several resources come back as one bundle rather than one bundle each, so a
 * dependency they share is carried once and created once on import. As separate
 * bundles it appears in every one of them, and importing the second collides on
 * creating it.
 *
 * The export is asynchronous because a bundle for a large workspace exceeds what
 * a single response can carry. This starts it, polls until the file is ready,
 * and downloads it; `ConflictException` from GetResourceExport is the "still
 * generating" signal and is what the polling loop waits on.
 *
 * @example
 * const one = await exportBundle(client, {
 *   resourceType: "applications",
 *   resourceId: applicationId,
 * });
 *
 * const several = await exportBundle(client, [
 *   { resourceType: "flows", resourceId: "MainFlow" },
 *   { resourceType: "flows", resourceId: "Billing" },
 * ]);
 */
export const exportBundle = async (
  client: AgenticCXDesignerClient,
  targets: ExportTarget | ExportTarget[],
  options: ExportOptions = {},
): Promise<ResourceBundle> => {
  const { timeoutMs = 600_000, pollIntervalMs = 2_000, clientToken } = options;
  const selection = Array.isArray(targets) ? targets : [targets];

  if (selection.length === 0) {
    throw new Error("exportBundle needs at least one resource to export.");
  }

  const started = await client.send(
    new ExportResourceCommand({
      resources: selection.map(({ resourceType, resourceId }) => ({
        resourceType,
        resourceIdentifier: resourceId,
      })),
      ...(clientToken === undefined ? {} : { clientToken }),
    }),
  );

  const downloadId = started.downloadId!;
  const deadline = Date.now() + timeoutMs;

  let url: string | undefined;
  while (url === undefined) {
    try {
      const download = await client.send(
        new GetResourceExportCommand({ downloadId }),
      );
      url = download.url!;
    } catch (error) {
      // A 409 means the workflow has not finished writing the file. Anything
      // else — the export failed, the id is unknown, the caller lost access —
      // is not something more waiting will fix.
      if ((error as { name?: string }).name !== "ConflictException") throw error;
      if (Date.now() >= deadline) {
        throw new Error(
          `Export ${downloadId} was still generating after ${Math.round(timeoutMs / 1000)}s. It may still complete; poll GetResourceExport with that id.`,
        );
      }
      await sleep(pollIntervalMs);
    }
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to download export ${downloadId}: ${response.status} ${response.statusText}`,
    );
  }

  const bundle = (await response.json()) as ResourceBundle;
  assertReadable(bundle);
  return bundle;
};

/**
 * Create everything in a bundle in the target workspace.
 *
 * Order matters and so do the ids. Most resources are keyed by a name you chose,
 * which survives the move; knowledge bases and guardrails are assigned an id on
 * creation, so they are created before the flows and applications that reference
 * them and their new ids are substituted in (see `remapIds`).
 *
 * Throws on the first failure, leaving what it already created in place — there
 * is no rollback. The returned `idMap` is what you need to reconcile a partial
 * run, so keep it.
 *
 * @example
 * const { idMap } = await importBundle(client, bundle);
 */
export const importBundle = async (
  client: AgenticCXDesignerClient,
  bundle: ResourceBundle,
): Promise<ImportOutcome> => {
  assertReadable(bundle);

  /**
   * A bundle's payloads are opaque: whatever the service produced for each
   * resource, carried verbatim. The generated command inputs require their own
   * fields, which the compiler cannot verify of a record read from a file, so
   * the courier has to assert here. A payload that is actually malformed comes
   * back as a ValidationException from the service, which is where the real
   * check belongs.
   */
  const asInput = <T>(payload: Record<string, unknown>): T =>
    payload as unknown as T;

  /**
   * Makes a create call send everything the bundle carried, not only what the
   * generated model declares: the serialiser drops a field it has no member
   * for, so the body is patched after serialisation (see restoreDropped).
   */
  const carrying = <
    C extends { middlewareStack: Pick<MiddlewareStack<any, any>, "add"> },
  >(
    command: C,
    carried: Record<string, unknown>,
  ): C => {
    command.middlewareStack.add(
      (next) => async (args) => {
        const request = args.request as {
          body?: string | Uint8Array;
          headers: Record<string, string>;
        };
        if (request.body !== undefined) {
          const sent =
            typeof request.body === "string"
              ? request.body
              : new TextDecoder().decode(request.body);
          const body = JSON.stringify(
            restoreDropped(JSON.parse(sent), withoutAssigned(carried)),
          );
          request.body = body;
          request.headers["content-length"] = String(
            new TextEncoder().encode(body).byteLength,
          );
        }
        return next(args);
      },
      { step: "build", name: "restoreCarriedFields", priority: "low" },
    );
    return command;
  };

  const idMap: Record<string, string> = {};
  const created: ImportOutcome["created"] = {};

  const createAll = async (
    type: BundleResourceType,
    payloads: Record<string, unknown>[],
    create: (payload: Record<string, unknown>) => Promise<unknown>,
  ) => {
    const results: Record<string, unknown>[] = [];
    for (const payload of payloads) {
      results.push((await create(payload)) as Record<string, unknown>);
    }
    created[type] = results;
    return results;
  };

  // Keep this sequence in step with IMPORT_ORDER in bundle-format.ts, which the
  // tests assert against.
  await createAll("contextVariables", bundle.contextVariables, (p) =>
    client.send(carrying(new CreateContextVariableCommand(asInput(p)), p)),
  );
  await createAll("analyticsTags", bundle.analyticsTags, (p) =>
    client.send(carrying(new CreateAnalyticsTagCommand(asInput(p)), p)),
  );
  await createAll("slotTypes", bundle.slotTypes, (p) =>
    client.send(carrying(new CreateSlotTypeCommand(asInput(p)), p)),
  );
  await createAll("dataRequests", bundle.dataRequests, (p) =>
    client.send(carrying(new CreateDataRequestCommand(asInput(p)), p)),
  );
  await createAll("modalities", bundle.modalities, (p) =>
    client.send(carrying(new CreateModalityCommand(asInput(p)), p)),
  );
  await createAll("liveSyncScripts", bundle.liveSyncScripts, (p) =>
    client.send(carrying(new CreateLiveSyncScriptCommand(asInput(p)), p)),
  );

  // Knowledge bases and guardrails are assigned their ids here, so everything
  // after this point goes through remapIds.
  const knowledgeBases: Record<string, unknown>[] = [];
  for (const entry of bundle.knowledgeBases) {
    const { knowledgeBase, articles } = splitKnowledgeBaseEntry(
      entry as Record<string, unknown>,
    );
    const result = (await client.send(
      carrying(
        new CreateKnowledgeBaseCommand(asInput(knowledgeBase)),
        knowledgeBase,
      ),
    )) as { knowledgeBaseId?: string };

    const oldId = (knowledgeBase as { knowledgeBaseId?: string })
      .knowledgeBaseId;
    if (oldId && result.knowledgeBaseId) idMap[oldId] = result.knowledgeBaseId;

    for (const article of articles) {
      await client.send(
        carrying(
          new CreateKnowledgeBaseArticleCommand(
            asInput({ ...article, knowledgeBaseId: result.knowledgeBaseId }),
          ),
          article,
        ),
      );
    }
    knowledgeBases.push(result as Record<string, unknown>);
  }
  created.knowledgeBases = knowledgeBases;

  const guardrails: Record<string, unknown>[] = [];
  for (const guardrail of bundle.guardrails) {
    const result = (await client.send(
      carrying(new CreateGuardrailCommand(asInput(guardrail)), guardrail),
    )) as { guardrailId?: string };
    const oldId = (guardrail as { guardrailId?: string }).guardrailId;
    if (oldId && result.guardrailId) idMap[oldId] = result.guardrailId;
    guardrails.push(result as Record<string, unknown>);
  }
  created.guardrails = guardrails;

  await createAll("flows", bundle.flows, (p) => {
    const flow = remapIds(p, idMap);
    return client.send(carrying(new CreateFlowCommand(asInput(flow)), flow));
  });
  // The serialiser writes defaultFlows back under their wire keys, which are
  // the keys the bundle carries, so the restore lines up with them.
  await createAll("applications", bundle.applications, (p) => {
    const application = remapIds(p, idMap);
    return client.send(
      carrying(
        new CreateApplicationCommand(asInput(toClientApplication(application))),
        application,
      ),
    );
  });

  return { idMap, created };
};
