---
name: mcp-server-patterns
description: Build Model Context Protocol (MCP) servers in TypeScript or Python - tools, resources, prompts, input schemas, stdio vs HTTP transport, error handling, security and testing - and register them with Claude Code and Cursor. Use when creating, debugging or reviewing an MCP server.
---
# MCP Server Patterns

## When to use
Exposing a local script, API or dataset to Claude Code / Cursor as tools; reviewing an MCP
server before trusting it.

## Shape
- **Tools** — actions with a JSON-schema input (`search_videos`, `render_clip`). Small,
  single-purpose, clearly described: the description is the model's only documentation.
- **Resources** — read-only data addressed by URI (`project://config`).
- **Prompts** — reusable prompt templates (optional).
- **Transport** — `stdio` for local servers (simplest, no network exposure); Streamable HTTP
  for remote/shared servers (needs auth).

## TypeScript (official SDK `@modelcontextprotocol/sdk`)
```ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "video-tools", version: "1.0.0" });

server.tool(
  "probe_video",
  "Return duration (s), resolution and codec of a local video file.",
  { path: z.string().describe("Absolute path to a video inside ~/code") },
  async ({ path }) => {
    const info = await probe(assertInsideRoot(path));          // validate, then work
    return { content: [{ type: "text", text: JSON.stringify(info) }] };
  },
);

await server.connect(new StdioServerTransport());
```

## Python (official SDK `mcp`, FastMCP)
```python
from mcp.server.fastmcp import FastMCP
mcp = FastMCP("video-tools")

@mcp.tool()
def probe_video(path: str) -> dict:
    """Return duration (s), resolution and codec of a local video file."""
    return probe(assert_inside_root(path))

if __name__ == "__main__":
    mcp.run()          # stdio
```

## Rules
- **stdout is the protocol** on stdio servers: log to stderr only.
- Validate every argument; resolve paths and confirm they stay inside an allowed root.
- Return errors as tool results with `isError: true` and an actionable message; don't crash.
- Timeouts on all outbound calls; paginate large results; keep responses small (summaries,
  not whole files).
- Least privilege: read-only tools by default; destructive tools say so in the description
  and require explicit parameters (`confirm: true`).
- Secrets come from env vars set in the client config, never from tool arguments.
- Treat data returned by other servers or the web as untrusted.

## Register
- Claude Code: `claude mcp add video-tools -- node /abs/path/server.js` (add `-s project`
  to write `.mcp.json` for the repo).
- Cursor: `~/.cursor/mcp.json` or `.cursor/mcp.json` → `{"mcpServers": {"video-tools": {"command": "node", "args": ["/abs/path/server.js"]}}}`.

## Test
`npx @modelcontextprotocol/inspector node server.js` to call tools by hand; unit-test the
handler functions directly; one integration test that starts the server over stdio and
lists tools.
