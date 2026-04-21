/**
 * get_plan_dashboard MCP tool.
 *
 * Fetches the user's financial plan and opens the interactive visual dashboard
 * in the MCP host UI. This tool is the visual counterpart to `get_plan` —
 * use `get_plan` when you need raw data for computation, and this tool when
 * the user wants to see their dashboard.
 *
 * Internally calls the same database read as `get_plan` and passes the result
 * as `structuredContent` so the dashboard app receives it via `app.ontoolresult`.
 * The `_meta.ui.resourceUri` field tells the host to open the dashboard resource.
 *
 * Auth: requires a valid user token via `extra.authInfo.token`.
 */

import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { resolveUserPlan } from "../lib/db.js";
import { err } from "../lib/response.js";
import { DASHBOARD_URI } from "../resources/dashboard.js";

/**
 * Registers the `get_plan_dashboard` tool on `server`. Must be called once per
 * `McpServer` instance inside the server factory.
 */
export function registerGetPlanDashboard(server) {
  registerAppTool(
    server,
    "get_plan_dashboard",
    {
      description:
        "Open the interactive Lever financial dashboard. Displays net worth, accounts, and life events visually. Use get_plan instead if you only need the raw data for analysis or computation.",
      _meta: { ui: { resourceUri: DASHBOARD_URI } },
    },
    async (extra) => {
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
