# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) server implementation using the streamable HTTP transport. The server exposes tools and resources via HTTP endpoints that can be consumed by MCP clients.

**Key Architecture:**
- Express server handling HTTP requests at `/mcp` endpoint
- MCP SDK for protocol handling and tool/resource registration
- StreamableHTTPServerTransport for each request (prevents request ID collisions)
- Zod for input/output schema validation

## Development Commands

**Build:**
```bash
pnpm exec tsc
```

**Run the server:**
```bash
node dist/server.js
```

Or set custom port:
```bash
PORT=8080 node dist/server.js
```

**Install dependencies:**
```bash
pnpm install
```

## Important Implementation Details

### Transport Pattern
A new `StreamableHTTPServerTransport` instance is created for **each request** in the `/mcp` POST handler. This prevents request ID collisions in concurrent scenarios. Never reuse transport instances across requests.

### Adding New Tools
Tools are registered with `server.registerTool()` and must specify:
- Name (string identifier)
- Configuration object with `title`, `description`, `inputSchema`, and `outputSchema`
- Handler function that returns `{ content, structuredContent }`

Example pattern (see src/server.ts:13-28):
```typescript
server.registerTool('toolName', {
    title: 'Display Name',
    description: 'What it does',
    inputSchema: { /* zod schemas */ },
    outputSchema: { /* zod schema */ }
}, async (input) => {
    return {
        content: [{ type: 'text', text: JSON.stringify(output) }],
        structuredContent: output
    };
});
```

### Adding New Resources
Resources use `ResourceTemplate` for URI patterns and are registered with `server.registerResource()`. The URI template uses `{param}` syntax for dynamic segments.

Example pattern (see src/server.ts:31-46):
```typescript
server.registerResource(
    'resourceName',
    new ResourceTemplate('scheme://{param}', { list: undefined }),
    { title: 'Display Name', description: 'What it provides' },
    async (uri, { param }) => ({
        contents: [{ uri: uri.href, text: 'content here' }]
    })
);
```

## Server Lifecycle

The server connects the transport on each request (line 63) and the transport is closed when the response closes (lines 59-61). This ensures clean cleanup of resources.

Server listens on port 3000 by default, configurable via `PORT` environment variable.

## Recipe Assistant Tools

This server implements a complete recipe assistant demo showcasing multi-tool AI workflows:

### Available Tools

1. **search_recipes** - Search TheMealDB API by recipe name/cuisine
2. **get_recipe_details** - Fetch full recipe with ingredients and instructions by ID
3. **scale_recipe** - Scale ingredient quantities from current to target servings
4. **convert_units** - Convert measurements between metric and imperial systems
5. **create_shopping_list** - Categorize ingredients by grocery store section
6. **estimate_cost** - Calculate approximate total cost with category breakdown

### Demo Flow

Example user request: *"I want to make seafood paella for 6 people tonight"*

The AI should chain tools:
1. Search for "paella" → get recipe IDs
2. Get details for chosen recipe (default 4 servings)
3. Scale from 4 → 6 servings
4. (Optional) Convert units to preferred system
5. Organize into shopping list by category
6. Estimate total cost

See `demo-flow.md` for detailed demonstration guide.
