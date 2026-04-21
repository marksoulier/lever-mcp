# Lever MCP — Claude Instructions

## Tool Authoring Pattern

Each tool lives in its own file under `tools/`. This makes it easy to add, remove, or
swap tools without touching unrelated code.

**Rules:**
- One file per tool. Name it after the tool: `tools/my_tool.js`.
- Export a single `register<ToolName>(server)` function. No default exports.
- Import shared utilities from `lib/db.js` (database) and `lib/response.js` (err/ok/nextEventId).
- Register the tool in `server.js` — import the register function and call it inside `createMcpServer()`.
- To remove a tool: delete the file and remove its import + call from `server.js`.

**Tools can call other tools' logic** by importing the underlying helper functions directly
(not by calling the MCP tool over the wire). If shared logic grows, extract it into `lib/`.

**Example — adding a new tool:**
```js
// tools/my_tool.js
import { z } from "zod";
import { resolveUserPlan } from "../lib/db.js";
import { err, ok } from "../lib/response.js";

export function registerMyTool(server) {
  server.registerTool("my_tool", { description: "...", inputSchema: { ... } }, async (args, extra) => {
    // ...
    return ok(result);
  });
}
```
```js
// server.js — add these two lines
import { registerMyTool } from "./tools/my_tool.js";
// inside createMcpServer():
registerMyTool(server);
```

## Architecture Principle (from Plan.md)

- **Tools** — computation, data reads, data writes. Work without any UI.
- **Dashboards** — MCP App resources (`resources/`) that consume tool output and render
  interactive views. Registered separately from tools.
- **Prompts** — conversation scripts (MCP Prompts primitive). Return structured instructions
  only; no computation inside a prompt.

Tools and dashboards are decoupled. A tool like `get_plan` should return clean data whether
or not a dashboard is open. The dashboard is opened separately via `get_plan_dashboard`.

## File Layout

```
tools/          one file per MCP tool
resources/      MCP App UI resources (dashboards)
lib/
  db.js         Supabase client + resolveUserPlan
  response.js   err(), ok(), nextEventId()
src/            browser-side dashboard UI (built by Vite → dist/)
schema.js       event schema loader
server.js       HTTP server + createMcpServer() assembler (imports from tools/ and resources/)
```
