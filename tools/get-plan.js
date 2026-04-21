/**
 * get_plan MCP tool.
 *
 * Returns the user's most recent financial plan as structured JSON. This tool
 * is pure data — it does not open any UI. Call `get_plan_dashboard` if you
 * want to display the interactive dashboard alongside the data.
 *
 * Auth: requires a valid user token via `extra.authInfo.token`.
 *
 * Returns structured content: `{ plan_name, plan_data, current_balances, updated_at }`
 */

import { resolveUserPlan } from "../lib/db.js";
import { err } from "../lib/response.js";

/**
 * Registers the `get_plan` tool on `server`. Must be called once per
 * `McpServer` instance inside the server factory.
 */
export function registerGetPlan(server) {
  server.registerTool(
    "get_plan",
    {
      description:
        "Get the user's most recent Lever financial plan. Returns raw plan data including accounts, events, balances, and projections. Call get_plan_dashboard instead if you want to open the interactive visual dashboard.",
    },
    async (_args, extra) => {
      const token = extra?.authInfo?.token;
      if (!token) return err("No token provided.");

      const { plan, error } = await resolveUserPlan(token);
      if (error) return err(error.message);
      if (!plan) return { content: [{ type: "text", text: "No financial plan found for this user." }] };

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
}
