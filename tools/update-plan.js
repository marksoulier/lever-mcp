/**
 * update_plan MCP tool.
 *
 * Modifies the user's financial plan stored in Supabase. Supports three
 * operations:
 *
 * - `add_event`    — appends a new financial life event. Build the event
 *                    object using `get_event_schema` first; parameter types
 *                    and values must match the schema.
 * - `remove_event` — removes an event by its numeric `id`.
 * - `update_field` — changes a single parameter value on an existing event,
 *                    identified by `event_id` and parameter `field` type key.
 *                    If the parameter does not exist yet it is added.
 *
 * Auth: requires a valid user token passed via `extra.authInfo.token`.
 *
 * After a successful write the tool returns `{ success, op, events_count }`.
 */

import { z } from "zod";
import { supabase, resolveUserPlan } from "../lib/db.js";
import { err, ok, nextEventId } from "../lib/response.js";
import { getEventSchema } from "../schema.js";

/**
 * Registers the `update_plan` tool on `server`. Must be called once per
 * `McpServer` instance inside the server factory.
 */
export function registerUpdatePlan(server) {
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

        event: z
          .object({
            type: z.string().describe("Event type from get_event_schema"),
            title: z.string().optional().describe("Display title for the event"),
            parameters: z
              .array(
                z.object({
                  type: z.string().describe("Parameter type key"),
                  value: z
                    .union([z.string(), z.number(), z.boolean()])
                    .describe("Parameter value"),
                })
              )
              .describe("Array of { type, value } pairs — only include editable parameters"),
          })
          .optional()
          .describe("Required for op=add_event"),

        event_id: z
          .number()
          .optional()
          .describe("Required for op=remove_event and op=update_field"),

        field: z
          .string()
          .optional()
          .describe("Parameter type key to update, required for op=update_field"),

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
        if (!schema)
          return err(`Unknown event type: "${event.type}". Call get_event_schema first.`);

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
        if (planData.events.length === before)
          return err(`No event found with id ${event_id}.`);

      } else if (op === "update_field") {
        if (event_id == null || !field || value == null)
          return err("op=update_field requires event_id, field, and value.");

        const ev = events.find((e) => e.id === event_id);
        if (!ev) return err(`No event found with id ${event_id}.`);

        const param = ev.parameters?.find((p) => p.type === field);
        if (param) {
          param.value = value;
        } else {
          const nextId =
            Math.max(...(ev.parameters ?? []).map((p) => p.id ?? 0), -1) + 1;
          ev.parameters = [...(ev.parameters ?? []), { id: nextId, type: field, value }];
        }
      }

      const { error: saveError } = await supabase
        .from(plan._table)
        .update({ plan_data: planData, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (saveError) return err(`Failed to save: ${saveError.message}`);

      return ok({ success: true, op, events_count: planData.events.length });
    }
  );
}
