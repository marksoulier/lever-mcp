/**
 * Lever Financial Dashboard MCP App resource.
 *
 * Registers the `ui://lever/financial-dashboard.html` resource with the MCP server.
 * This resource serves the pre-built single-file HTML bundle from `dist/mcp-app.html`,
 * which is the interactive financial dashboard rendered inside the MCP host.
 *
 * The dashboard is opened automatically when the `get_plan` tool runs, via the
 * `_meta.ui.resourceUri` field set on that tool's response.
 *
 * Build the bundle before starting the server:
 *   npm run build
 */

import {
  registerAppResource,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import fs from "node:fs/promises";
import path from "node:path";

export const DASHBOARD_URI = "ui://lever/financial-dashboard.html";

const DIST_DIR = path.join(import.meta.dirname, "..", "dist");

/**
 * Registers the dashboard resource on `server`. Must be called once per
 * `McpServer` instance inside the server factory.
 */
export function registerDashboard(server) {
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
}
