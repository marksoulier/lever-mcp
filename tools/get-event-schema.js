/**
 * get_event_schema MCP tool.
 *
 * Exposes the Lever event schema to AI assistants so they can build valid
 * `update_plan` calls. Two modes:
 *
 * - Called with no arguments: returns a compact list of all supported event
 *   types (`type`, `display_name`, `description`).
 * - Called with `event_type`: returns the full parameter spec for that event
 *   type, including parameter names, units, defaults, and advanced flags.
 *
 * This tool requires no authentication — the schema is static and public.
 *
 * Always call this tool before calling `update_plan` with `op=add_event` to
 * ensure you supply the correct parameter types and values.
 */

import { z } from "zod";
import { eventList, getEventSchema } from "../schema.js";
import { err, ok } from "../lib/response.js";

/**
 * Registers the `get_event_schema` tool on `server`. Must be called once per
 * `McpServer` instance inside the server factory.
 */
export function registerGetEventSchema(server) {
  server.registerTool(
    "get_event_schema",
    {
      description: [
        "Look up the schema for Lever financial plan events.",
        "Call with no arguments to list all supported event types.",
        "Call with event_type to get the full parameter spec for that type —",
        "do this before calling update_plan to add an event.",
      ].join(" "),
      inputSchema: {
        event_type: z
          .string()
          .optional()
          .describe(
            "Event type identifier (e.g. 'get_job', 'buy_house'). Omit to list all supported types."
          ),
      },
    },
    async ({ event_type }) => {
      if (!event_type) {
        return ok({ supported_event_types: eventList });
      }

      const schema = getEventSchema(event_type);
      if (!schema)
        return err(
          `Unknown event type: "${event_type}". Call get_event_schema with no arguments to see supported types.`
        );

      return ok(schema);
    }
  );
}
