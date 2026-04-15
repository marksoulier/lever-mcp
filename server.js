import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { createServer } from "http";
import { z } from "zod";
import { eventList, getEventSchema } from "./schema.js";
import {
  registerAppTool,
  registerAppResource,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import fs from "node:fs/promises";
import path from "node:path";

const DIST_DIR = path.join(import.meta.dirname, "dist");
const DASHBOARD_URI = "ui://lever/financial-dashboard.html";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ── helpers ──────────────────────────────────────────────────────────────────

async function resolveUserPlan(token) {
  // Try anonymous user plans first
  let { data: plan, error } = await supabase
    .from("anonymous_plans")
    .select("id, plan_name, plan_data, current_balances, updated_at, anonymous_user_id")
    .eq("anonymous_user_id", token)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return { error };

  if (!plan) {
    // Fall back to authenticated user
    ({ data: plan, error } = await supabase
      .from("plans")
      .select("id, plan_name, plan_data, current_balances, updated_at, user_id")
      .eq("user_id", token)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle());

    if (error) return { error };
    if (plan) plan._table = "plans";
  } else {
    plan._table = "anonymous_plans";
  }

  return { plan };
}

function nextEventId(events) {
  if (!events?.length) return 1;
  return Math.max(...events.map((e) => e.id ?? 0)) + 1;
}

function err(msg) {
  return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
}

function ok(data) {
  return { content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}

// ── MCP server factory ────────────────────────────────────────────────────────

function createMcpServer() {
  const server = new McpServer({ name: "lever-mcp", version: "1.0.0" });

  // ── get_plan ────────────────────────────────────────────────────────────────
  registerAppTool(
    server,
    "get_plan",
    {
      description: "Get the user's most recent Lever financial plan and display an interactive financial dashboard",
      _meta: { ui: { resourceUri: DASHBOARD_URI } },
    },
    async (extra) => {
      const token = extra?.authInfo?.token;
      if (!token) return err("No token provided.");

      const { plan, error } = await resolveUserPlan(token);
      if (error) return err(error.message);
      if (!plan) return ok("No financial plan found for this user.");

      const data = {
        plan_name: plan.plan_name,
        plan_data: plan.plan_data,
        current_balances: plan.current_balances,
        updated_at: plan.updated_at,
      };

      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        structuredContent: data,
      };
    }
  );

  // ── dashboard resource ──────────────────────────────────────────────────────
  registerAppResource(
    server,
    "Lever Financial Dashboard",
    DASHBOARD_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async () => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "mcp-app.html"),
        "utf-8"
      );
      return {
        contents: [{ uri: DASHBOARD_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    }
  );

  // ── get_event_schema ────────────────────────────────────────────────────────
  server.registerTool(
    "get_event_schema",
    {
      description: [
        "Look up the schema for Lever financial plan events.",
        "Call with no arguments to list all supported event types.",
        "Call with event_type to get the full parameter spec for that type — do this before calling update_plan to add an event.",
      ].join(" "),
      inputSchema: {
        event_type: z
          .string()
          .optional()
          .describe("Event type identifier (e.g. 'get_job', 'buy_house'). Omit to list all supported types."),
      },
    },
    async ({ event_type }) => {
      if (!event_type) {
        return ok({ supported_event_types: eventList });
      }

      const schema = getEventSchema(event_type);
      if (!schema) return err(`Unknown event type: "${event_type}". Call get_event_schema with no arguments to see supported types.`);

      return ok(schema);
    }
  );

  // ── update_plan ─────────────────────────────────────────────────────────────
  server.registerTool(
    "update_plan",
    {
      description: [
        "Modify the user's financial plan. Supports three operations:",
        "(1) add_event — add a new event. Build the event object using get_event_schema first.",
        "(2) remove_event — remove an event by its id.",
        "(3) update_field — change a single parameter value on an existing event by event id and parameter type.",
      ].join(" "),
      inputSchema: {
        op: z
          .enum(["add_event", "remove_event", "update_field"])
          .describe("Operation to perform"),

        // add_event
        event: z
          .object({
            type: z.string().describe("Event type from get_event_schema"),
            title: z.string().optional().describe("Display title for the event"),
            parameters: z
              .array(
                z.object({
                  type: z.string().describe("Parameter type key"),
                  value: z.union([z.string(), z.number(), z.boolean()]).describe("Parameter value"),
                })
              )
              .describe("Array of { type, value } pairs — only include editable parameters"),
          })
          .optional()
          .describe("Required for op=add_event"),

        // remove_event / update_field
        event_id: z
          .number()
          .optional()
          .describe("Required for op=remove_event and op=update_field"),

        // update_field
        field: z.string().optional().describe("Parameter type key to update, required for op=update_field"),
        value: z
          .union([z.string(), z.number(), z.boolean()])
          .optional()
          .describe("New value for the field, required for op=update_field"),
      },
    },
    async ({ op, event, event_id, field, value }, extra) => {
      const token = extra?.authInfo?.token;
      if (!token) return err("No token provided.");

      const { plan, error } = await resolveUserPlan(token);
      if (error) return err(error.message);
      if (!plan) return err("No financial plan found.");

      const planData = plan.plan_data;
      const events = planData.events ?? [];

      if (op === "add_event") {
        if (!event) return err("op=add_event requires an event object.");

        const schema = getEventSchema(event.type);
        if (!schema) return err(`Unknown event type: "${event.type}". Call get_event_schema first.`);

        // Build parameter array with sequential ids
        const parameters = (event.parameters ?? []).map((p, i) => ({
          id: i,
          type: p.type,
          value: p.value,
        }));

        const newEvent = {
          id: nextEventId(events),
          hide: false,
          type: event.type,
          title: event.title ?? schema.display_name,
          description: schema.description,
          is_recurring: false,
          parameters,
          event_functions: [],
          updating_events: [],
        };

        planData.events = [...events, newEvent];

      } else if (op === "remove_event") {
        if (event_id == null) return err("op=remove_event requires event_id.");
        const before = events.length;
        planData.events = events.filter((e) => e.id !== event_id);
        if (planData.events.length === before) return err(`No event found with id ${event_id}.`);

      } else if (op === "update_field") {
        if (event_id == null || !field || value == null)
          return err("op=update_field requires event_id, field, and value.");

        const ev = events.find((e) => e.id === event_id);
        if (!ev) return err(`No event found with id ${event_id}.`);

        const param = ev.parameters?.find((p) => p.type === field);
        if (param) {
          param.value = value;
        } else {
          // Add as new parameter if it doesn't exist yet
          const nextId = Math.max(...(ev.parameters ?? []).map((p) => p.id ?? 0), -1) + 1;
          ev.parameters = [...(ev.parameters ?? []), { id: nextId, type: field, value }];
        }
      }

      // Persist
      const { error: saveError } = await supabase
        .from(plan._table)
        .update({ plan_data: planData, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (saveError) return err(`Failed to save: ${saveError.message}`);

      return ok({ success: true, op, events_count: planData.events.length });
    }
  );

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
    res.writeHead(401, { "Content-Type": "application/json" })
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
