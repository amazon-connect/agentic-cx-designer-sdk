// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
$version: "2"

namespace com.amazon.connect.acxd.sdk

// ============================================================================
// Operations — DataRequests
// ============================================================================
/// Lists all data requests for the workspace, paginated.
@http(method: "GET", uri: "/sdk/data-requests")
@readonly
@paginated(inputToken: "nextToken", outputToken: "nextToken", items: "items", pageSize: "maxResults")
operation ListDataRequests {
    input: ListDataRequestsRequest
    output: ListDataRequestsResponse
    errors: [
        ValidationException
        InternalServerException
    ]
}

/// Creates a new data request.
@http(method: "POST", uri: "/sdk/data-requests", code: 201)
operation CreateDataRequest {
    input: CreateDataRequestRequest
    output: DataRequest
    errors: [
        ValidationException
        ConflictException
        InternalServerException
    ]
}

/// Retrieves a single data request by ID.
@http(method: "GET", uri: "/sdk/data-requests/{dataRequestIdentifier}")
@readonly
operation GetDataRequest {
    input: GetDataRequestRequest
    output: DataRequest
    errors: [
        ValidationException
        ResourceNotFoundException
        InternalServerException
    ]
}

/// Updates an existing data request.
@http(method: "PATCH", uri: "/sdk/data-requests/{dataRequestIdentifier}")
@idempotent
operation UpdateDataRequest {
    input: UpdateDataRequestRequest
    output: DataRequest
    errors: [
        ResourceNotFoundException
        ValidationException
        InternalServerException
    ]
}

/// Deletes a data request by ID.
@http(method: "DELETE", uri: "/sdk/data-requests/{dataRequestIdentifier}", code: 204)
@idempotent
operation DeleteDataRequest {
    input: DeleteDataRequestRequest
    errors: [
        ValidationException
        ResourceNotFoundException
        InternalServerException
    ]
}

// ============================================================================
// Custom Types — DataRequests
// ============================================================================
/// Data request identifier — alphanumeric characters only.
@pattern("^[A-Za-z0-9]+$")
@length(min: 3, max: 100)
string DataRequestId

enum DataRequestFieldType {
    TEXT = "text"
    NUMBER = "number"
    BOOLEAN = "boolean"
    LIST_TEXT = "list<text>"
    OBJECT = "object"
    LIST_OBJECT = "list<object>"
}

enum WebhookImplementation {
    INLINE_STATIC = "inline-static"
    EXTERNAL = "external"
    FLOW_MODULE = "flow-module"
    MCP = "mcp"

    /// OAuth 2.0 client-credentials data request.
    OAUTH = "oauth"
}

enum WebhookMethod {
    DELETE = "DELETE"
    GET = "GET"
    PATCH = "PATCH"
    POST = "POST"
    PUT = "PUT"
}

// ============================================================================
// Request/Response Structures
// ============================================================================
structure ListDataRequestsRequest {
    @httpQuery("nextToken")
    nextToken: String

    @httpQuery("maxResults")
    @range(min: 1, max: 500)
    maxResults: Integer
}

structure ListDataRequestsResponse {
    @required
    items: DataRequestList

    nextToken: String
}

structure CreateDataRequestRequest {
    @required
    dataRequestId: DataRequestId

    @required
    type: DataRequestFieldType

    @required
    webhook: WebhookConfig

    requestSchema: Document

    responseSchema: Document

    sensitive: Boolean

    @length(max: 200)
    description: String

    metadata: DataRequestMetadata
}

structure GetDataRequestRequest {
    @required
    @httpLabel
    dataRequestIdentifier: DataRequestId
}

structure UpdateDataRequestRequest {
    @required
    @httpLabel
    dataRequestIdentifier: DataRequestId

    type: DataRequestFieldType

    webhook: WebhookConfig

    requestSchema: Document

    responseSchema: Document

    sensitive: Boolean

    @length(max: 200)
    description: String

    metadata: DataRequestMetadata
}

structure DeleteDataRequestRequest {
    @required
    @httpLabel
    dataRequestIdentifier: DataRequestId
}

// ============================================================================
// Resource Shapes
// ============================================================================
/// Full data request resource.
structure DataRequest {
    @required
    dataRequestId: DataRequestId

    @required
    type: DataRequestFieldType

    @required
    webhook: WebhookConfig

    requestSchema: Document

    responseSchema: Document

    sensitive: Boolean

    @length(max: 200)
    description: String

    metadata: DataRequestMetadata

    @required
    createdAt: DateTime

    @required
    updatedAt: DateTime

    updatedBy: String
}

structure DataRequestMetadata {
    @length(max: 512)
    path: String

    tags: DataRequestTagList
}

// ============================================================================
// Webhook Configuration
// ============================================================================
/// Webhook configuration for a data request.
structure WebhookConfig {
    @required
    implementation: WebhookImplementation

    method: WebhookMethod

    @length(max: 2048)
    url: String

    headers: WebhookHeaderList

    @length(max: 200000)
    code: String

    environments: WebhookEnvironments

    provider: WebhookProvider

    flowModule: FlowModuleConfig

    flowModuleEnvironments: FlowModuleEnvironments

    mcp: WebhookMcpConfig

    /// OAuth 2.0 configuration; present only when implementation is `oauth`.
    oauth: WebhookOAuthConfig

    oauthDataRequestId: DataRequestId

    sendContext: Boolean
}

structure FlowModuleConfig {
    @required
    @length(min: 1, max: 256)
    moduleId: String

    alias: String

    @range(min: 1)
    version: Integer

    @length(max: 200000)
    mockResponse: String
}

structure FlowModuleEnvironments {
    production: FlowModuleEnvironment
    development: FlowModuleEnvironment
}

structure FlowModuleEnvironment {
    @length(min: 1, max: 256)
    moduleId: String

    alias: String

    @range(min: 1)
    version: Integer
}

structure WebhookMcpConfig {
    method: WebhookMethod

    @length(max: 2048)
    url: String

    headers: WebhookHeaderList

    environments: WebhookEnvironments

    tools: McpToolList

    syncedAt: DateTime
}

/// OAuth 2.0 client-credentials configuration for a data request.
///
/// `clientSecret` carries a secret-reference token (`{name:NLX.Secret}`), never
/// a plaintext value. The access token is fetched and cached at runtime and is
/// never persisted here.
structure WebhookOAuthConfig {
    @required
    grantType: WebhookOAuthGrantType

    @required
    @length(max: 2048)
    tokenEndpointUrl: String

    @required
    @length(max: 2048)
    clientId: String

    @required
    clientSecret: WebhookOAuthClientSecret

    @length(max: 2048)
    scopes: String

    @required
    clientAuthMethod: WebhookOAuthClientAuthMethod
}

/// Secret-reference token (`{name:NLX.Secret}`) for the OAuth client secret,
/// never a plaintext value. `@sensitive` so it is redacted in CloudTrail and
/// logs.
@sensitive
@length(max: 4096)
string WebhookOAuthClientSecret

/// OAuth 2.0 grant type. Only the machine-to-machine client-credentials flow is
/// supported.
enum WebhookOAuthGrantType {
    CLIENT_CREDENTIALS = "client_credentials"
}

/// How the client credentials are presented on the token request.
enum WebhookOAuthClientAuthMethod {
    CLIENT_SECRET_BASIC = "client_secret_basic"
    CLIENT_SECRET_POST = "client_secret_post"
}

structure WebhookEnvironments {
    production: WebhookEnvironment
    development: WebhookEnvironment
}

structure WebhookEnvironment {
    @required
    @length(max: 2048)
    url: String

    headers: WebhookHeaderList
}

structure McpTool {
    @required
    @pattern("^[A-Za-z0-9 _-]+$")
    @length(min: 1, max: 256)
    name: String

    @length(max: 4096)
    description: String

    enabled: Boolean

    requestSchema: Document

    responseSchema: Document

    annotations: Document
}

@length(max: 100)
list McpToolList {
    member: McpTool
}

structure WebhookHeader {
    @required
    @length(max: 128)
    key: String

    @required
    @length(max: 4096)
    value: String

    sensitive: Boolean

    dynamic: Boolean

    required: Boolean
}

structure WebhookProvider {
    providerId: String
    actionId: String
}

// ============================================================================
// Lists
// ============================================================================
list DataRequestList {
    member: DataRequest
}

list WebhookHeaderList {
    member: WebhookHeader
}

@length(max: 5)
list DataRequestTagList {
    member: DataRequestTag
}

@length(min: 1, max: 256)
string DataRequestTag
