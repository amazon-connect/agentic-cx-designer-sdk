# Role permissions by operation

Use this table to build a custom role (`CreateRole` / `UpdateRole`) with the least
privilege an integration needs. A call made without the listed permission fails with
`403`. `GetRolePermissions` returns the same permission IDs, with names and categories.

- **Permission IDs** are the SDK names, for example `ds:CreateApplication`. They are not
  the names used inside the Admin Hub UI (see [Naming](#naming)).
- Each operation needs **only** the permissions listed. Where more than one is listed, the
  caller needs all of them.
- A `Get*` or `List*` permission never implies a write permission. A write permission
  does not imply the read: `UpdateX` does not grant `GetX` or `ListX`.

## Naming

Some resources are named differently in the SDK and in the product's internal
permission IDs. Role APIs return the SDK name and also accept the internal name, which
they store as the SDK name. The other columns are for reading older roles, audit trails
and error messages.

| SDK resource   | Internal name | Example SDK permission         | Internal equivalent            |
| -------------- | ------------- | ------------------------------ | ------------------------------ |
| Application    | Bot           | `ds:CreateApplicationDeployment` | `ds:CreateBotDeployment`     |
| Data request   | Variable      | `ds:InvokeDataRequest`         | `ds:InvokeVariable`            |
| Slot type      | Slot          | `ds:GetSlotType`               | `ds:GetSlot`                   |
| Modality       | Model         | `ds:ListModalities`            | `ds:ListModels`                |
| Live sync script | Journey     | `ds:CreateLiveSyncScriptBuild` | `ds:CreateJourneyBuild`        |
| Flow           | Intent + Tree | `ds:UpdateFlow`                | `ds:UpdateIntent` + `ds:UpdateTree` |

A flow permission covers both halves of a flow, so granting `ds:UpdateFlow` grants
`ds:UpdateIntent` and `ds:UpdateTree`. Guardrails, knowledge bases, secrets,
context variables, analytics tags and translations keep the same name everywhere.

## Applications

| Operation                      | Required permission                |
| ------------------------------ | ---------------------------------- |
| `ListApplications`             | `ds:ListApplications`              |
| `GetApplication`               | `ds:GetApplication`                |
| `CreateApplication`            | `ds:CreateApplication`             |
| `UpdateApplication`            | `ds:UpdateApplication`             |
| `DeleteApplication`            | `ds:DeleteApplication`             |
| `ListApplicationBuilds`        | `ds:ListApplicationBuilds`         |
| `GetApplicationBuild`          | `ds:GetApplicationBuild`           |
| `GetApplicationBuildDiff`      | `ds:GetApplicationBuild`           |
| `CreateApplicationBuild`       | `ds:CreateApplicationBuild`        |
| `ListApplicationDeployments`   | `ds:ListApplicationDeployments`    |
| `GetApplicationDeployment`     | `ds:GetApplicationDeployment`      |
| `CreateApplicationDeployment`  | `ds:CreateApplicationDeployment`   |
| `UpdateApplicationDeployment`  | `ds:UpdateApplicationDeployment`   |
| `DeleteApplicationDeployment`  | `ds:DeleteApplicationDeployment`   |

## Flows

| Operation     | Required permission |
| ------------- | ------------------- |
| `ListFlows`   | `ds:ListFlows`      |
| `GetFlow`     | `ds:GetFlow`        |
| `CreateFlow`  | `ds:CreateFlow`     |
| `UpdateFlow`  | `ds:UpdateFlow`     |
| `DeleteFlow`  | `ds:DeleteFlow`     |

## Data requests, slot types and modalities

| Operation           | Required permission                      |
| ------------------- | ---------------------------------------- |
| `ListDataRequests`  | `ds:ListDataRequests`                    |
| `GetDataRequest`    | `ds:GetDataRequest`                      |
| `CreateDataRequest` | `ds:CreateDataRequest`, `ds:ListSecrets` |
| `UpdateDataRequest` | `ds:UpdateDataRequest`, `ds:ListSecrets` |
| `DeleteDataRequest` | `ds:DeleteDataRequest`                   |
| `ListSlotTypes`     | `ds:ListSlotTypes`                       |
| `GetSlotType`       | `ds:GetSlotType`                         |
| `CreateSlotType`    | `ds:CreateSlotType`                      |
| `UpdateSlotType`    | `ds:UpdateSlotType`, `ds:GetSlotType`    |
| `DeleteSlotType`    | `ds:DeleteSlotType`                      |
| `ListModalities`    | `ds:ListModalities`                      |
| `GetModality`       | `ds:GetModality`                         |
| `CreateModality`    | `ds:CreateModality`                      |
| `UpdateModality`    | `ds:UpdateModality`                      |
| `DeleteModality`    | `ds:DeleteModality`                      |

## Live sync scripts

| Operation                          | Required permission                    |
| ---------------------------------- | -------------------------------------- |
| `ListLiveSyncScripts`              | `ds:ListLiveSyncScripts`               |
| `GetLiveSyncScript`                | `ds:GetLiveSyncScript`                 |
| `CreateLiveSyncScript`             | `ds:CreateLiveSyncScript`              |
| `UpdateLiveSyncScript`             | `ds:UpdateLiveSyncScript`              |
| `DeleteLiveSyncScript`             | `ds:DeleteLiveSyncScript`              |
| `ListLiveSyncScriptBuilds`         | `ds:ListLiveSyncScriptBuilds`          |
| `GetLiveSyncScriptBuild`           | `ds:GetLiveSyncScriptBuild`            |
| `CreateLiveSyncScriptBuild`        | `ds:CreateLiveSyncScriptBuild`         |
| `ListLiveSyncScriptDeployments`    | `ds:ListLiveSyncScriptDeployments`     |
| `GetLiveSyncScriptDeployment`      | `ds:GetLiveSyncScriptDeployment`       |
| `CreateLiveSyncScriptDeployment`   | `ds:CreateLiveSyncScriptDeployment`    |
| `UpdateLiveSyncScriptDeployment`   | `ds:UpdateLiveSyncScriptDeployment`    |
| `DeleteLiveSyncScriptDeployment`   | `ds:DeleteLiveSyncScriptDeployment`    |

## Guardrails

| Operation               | Required permission        |
| ----------------------- | -------------------------- |
| `ListGuardrails`        | `ds:ListGuardrails`        |
| `GetGuardrail`          | `ds:GetGuardrail`          |
| `CreateGuardrail`       | `ds:CreateGuardrail`       |
| `UpdateGuardrail`       | `ds:UpdateGuardrail`       |
| `DeleteGuardrail`       | `ds:DeleteGuardrail`       |
| `TestGuardrail`         | `ds:TestGuardrail`         |
| `ListGuardrailEvents`   | `ds:ListGuardrailEvents`   |

## Knowledge bases

| Operation                       | Required permission                    |
| ------------------------------- | -------------------------------------- |
| `ListKnowledgeBases`            | `ds:ListKnowledgeBases`                |
| `GetKnowledgeBase`              | `ds:GetKnowledgeBase`                  |
| `CreateKnowledgeBase`           | `ds:CreateKnowledgeBase`               |
| `UpdateKnowledgeBase`           | `ds:UpdateKnowledgeBase`               |
| `DeleteKnowledgeBase`           | `ds:DeleteKnowledgeBase`               |
| `CloneKnowledgeBase`            | `ds:CloneKnowledgeBase`                |
| `PublishKnowledgeBase`          | `ds:PublishKnowledgeBase`              |
| `ListKnowledgeBasePublications` | `ds:ListKnowledgeBaseDeployments`      |
| `GetKnowledgeBasePublication`   | `ds:GetKnowledgeBaseDeployment`        |
| `ListKnowledgeBaseArticles`     | `ds:ListKnowledgeBaseArticles`         |
| `GetKnowledgeBaseArticle`       | `ds:GetKnowledgeBaseArticle`           |
| `CreateKnowledgeBaseArticle`    | `ds:CreateKnowledgeBaseArticle`        |
| `UpdateKnowledgeBaseArticle`    | `ds:UpdateKnowledgeBaseArticle`        |
| `DeleteKnowledgeBaseArticle`    | `ds:DeleteKnowledgeBaseArticle`        |
| `ListKnowledgeBaseDocuments`    | `ds:ListKnowledgeBaseDocuments`        |
| `GetKnowledgeBaseDocument`      | `ds:GetKnowledgeBaseDocument`          |
| `PutKnowledgeBaseDocument`      | `ds:UploadKnowledgeBaseDocument`       |
| `DeleteKnowledgeBaseDocument`   | `ds:DeleteKnowledgeBaseDocument`       |

## Secrets, context variables and analytics tags

Creating, updating and deleting context variables or analytics tags all use the single
`Update` permission.

| Operation                | Required permission           |
| ------------------------ | ----------------------------- |
| `ListSecrets`            | `ds:ListSecrets`              |
| `GetSecret`              | `ds:GetSecret`                |
| `CreateSecret`           | `ds:CreateSecret`             |
| `UpdateSecret`           | `ds:UpdateSecret`             |
| `DeleteSecret`           | `ds:DeleteSecret`             |
| `ListContextVariables`   | `ds:ListContextAttributes`    |
| `CreateContextVariable`  | `ds:UpdateContextAttributes`  |
| `UpdateContextVariable`  | `ds:UpdateContextAttributes`  |
| `DeleteContextVariable`  | `ds:UpdateContextAttributes`  |
| `ListAnalyticsTags`      | `ds:ListAnalyticsTags`        |
| `CreateAnalyticsTag`     | `ds:UpdateAnalyticsTags`      |
| `UpdateAnalyticsTag`     | `ds:UpdateAnalyticsTags`      |
| `DeleteAnalyticsTag`     | `ds:UpdateAnalyticsTags`      |

## Conversations, logs and audit trails

| Operation               | Required permission     |
| ----------------------- | ----------------------- |
| `ListConversations`     | `ds:ListConversations`  |
| `GetConversation`       | `ds:GetConversation`    |
| `QueryLogs`             | `ds:GetNLULogs`         |
| `StartTrailQuery`       | `ds:ListAuditTrails`    |
| `GetTrailQueryResults`  | `ds:ListAuditTrails`    |

## Languages, translations and downloads

| Operation                      | Required permission                  |
| ------------------------------ | ------------------------------------ |
| `UpdateWorkspaceLanguages`     | `ds:UpdateSupportedLanguages`        |
| `PropagateWorkspaceLanguages`  | `ds:UpdateResourceSupportedLanguages`|
| `GetResourceTranslations`      | `ds:GetTranslations`                 |
| `PutResourceTranslations`      | `ds:UpdateTranslations`              |
| `StartTranslationJob`          | `ds:TranslateContent`                |
| `ListTranslationJobs`          | `ds:ListTranslationJobs`             |
| `GetTranslationJob`            | `ds:GetTranslationJob`               |
| `GetDownload`                  | `ds:DownloadContent`                 |

## Exports

`ExportResource` and `GetResourceExport` need all of the following, whatever the export
contains:

`ds:ListAnalyticsTags`, `ds:ListApplications`, `ds:ListChannels`,
`ds:ListContextAttributes`, `ds:ListDataRequests`, `ds:ListFlows`, `ds:ListGuardrails`,
`ds:ListKnowledgeBases`, `ds:ListModalities`, `ds:ListSecrets`, `ds:ListSlotTypes`,
`ds:ListTeamIntegrations`.

## Versions

`ListResourceVersions` and `GetResourceVersion` check the read permission of the
resource type being read: the matching `ds:Get*` permission for flows, live sync
scripts, slot types, data requests or guardrails.

## Not covered

These operations were not found to check a per-operation permission, so they are not in
the tables above. Account and workspace administration (users, roles, programmatic users,
API tokens, workspaces, team) is limited to administrators; see the README.

`GetWorkspaceLanguages`, `GetTeam`,
`ListWorkspaces`, `GetWorkspace`, `CreateWorkspace`, `UpdateWorkspace`,
`DeleteWorkspace`, `ListUsers`, `GetUser`, `CreateUser`, `UpdateUser`, `DeleteUser`,
`ListRoles`, `GetRole`, `CreateRole`, `UpdateRole`, `DeleteRole`, `GetRolePermissions`,
`ListProgrammaticUsers`, `GetProgrammaticUser`, `CreateProgrammaticUser`,
`UpdateProgrammaticUser`, `DeleteProgrammaticUser`, `ListApiTokens`, `CreateApiToken`,
`DeleteApiToken`.
