/**
 * Lever MCP HTTP server entry point.
 *
 * Starts a plain Node.js HTTP server that accepts MCP requests at `GET/POST /mcp`.
 * A fresh `McpServer` instance is created per request (stateless — no session pooling).
 *
 * Auth: users pass their UUID as a `?token=` query parameter. The token is
 * forwarded through the MCP transport so tool handlers can read it from
 * `extra.authInfo.token`.
 *
 * Usage:
 *   node --env-file=.env server.js
 *
 * Required env vars: SUPABASE_URL, SUPABASE_ANON_KEY
 * Optional env vars: PORT (default 3000)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "http";

import { registerGetPlan } from "./tools/get-plan.js";
import { registerGetPlanDashboard } from "./tools/get-plan-dashboard.js";
import { registerGetEventSchema } from "./tools/get-event-schema.js";
import { registerUpdatePlan } from "./tools/update-plan.js";
import { registerDashboard } from "./resources/dashboard.js";

// ── MCP server factory ────────────────────────────────────────────────────────

function createMcpServer() {
  const server = new McpServer({ name: "lever-mcp", version: "1.0.0" });

  registerGetPlan(server);
  registerGetPlanDashboard(server);
  registerDashboard(server);
  registerGetEventSchema(server);
  registerUpdatePlan(server);

  return server;
}

// ── HTTP server ───────────────────────────────────────────────────────────────

const httpServer = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname !== "/mcp") {
    res.writeHead(404).end();
    return;
  }

  const token = url.searchParams.get("token");
  if (!token) {
    res
      .writeHead(401, { "Content-Type": "application/json" })
      .end(JSON.stringify({ error: "Missing token" }));
    return;
  }

  req.auth = { token, clientId: token, scopes: [] };

  const mcpServer = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  res.on("close", () => mcpServer.close());

  await mcpServer.connect(transport);

  const body = await readBody(req);
  await transport.handleRequest(req, res, body);
});

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString();
      resolve(raw ? JSON.parse(raw) : null);
    });
  });
}

const port = process.env.PORT || 3000;
httpServer.listen(port, () => {
  console.log(`Lever MCP server on port ${port}`);
  console.log(`Connect via: http://localhost:${port}/mcp?token=<user-uuid>`);
});
