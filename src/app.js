/**
 * Lever Financial Dashboard — MCP App entry point.
 *
 * Bootstraps the MCP App lifecycle using the `@modelcontextprotocol/ext-apps`
 * client SDK. Wires up host context (theme, fonts, safe-area insets) and
 * tool result handling, then delegates rendering to `renderDashboard`.
 *
 * Event flow:
 *   app.connect()            → registers with the MCP host
 *   app.onhostcontextchanged → applies theme / font / safe-area updates
 *   app.ontoolinput          → shows a loading spinner while `get_plan` runs
 *   app.ontoolresult         → calls renderDashboard with structuredContent
 *                              (falls back to parsing the text content JSON)
 *   app.onteardown           → cleanup (no-op for this app)
 *   app.onerror              → logs errors to the console
 *
 * This file is the Vite entry point configured in `mcp-app.html`.
 */

import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

import { STYLES } from "./styles.js";
import { escHtml } from "./helpers.js";
import { renderDashboard } from "./render.js";

const root = document.getElementById("root");

function showState(type, msg) {
  root.innerHTML = `<style>${STYLES}</style><div class="${type}">${escHtml(msg)}</div>`;
}

const app = new App({ name: "Lever Financial Dashboard", version: "1.0.0" });

function applyContext(ctx) {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
  if (ctx.safeAreaInsets) {
    const { top, right, bottom, left } = ctx.safeAreaInsets;
    root.style.padding = `${top + 20}px ${right + 20}px ${bottom + 20}px ${left + 20}px`;
  }
}

app.onhostcontextchanged = applyContext;

app.ontoolinput = () => {
  showState("loading", "Loading financial plan…");
};

app.ontoolresult = (result) => {
  const data = result.structuredContent;
  if (data?.plan_data) {
    root.innerHTML = renderDashboard(data);
    return;
  }
  try {
    const text = result.content?.find((c) => c.type === "text")?.text;
    const parsed = JSON.parse(text);
    if (parsed?.plan_data) {
      root.innerHTML = renderDashboard(parsed);
      return;
    }
    showState("empty", text ?? "No plan data found.");
  } catch {
    showState("error", "Could not parse plan data.");
  }
};

app.onteardown = async () => ({});
app.onerror = console.error;

app.connect().then(() => {
  const ctx = app.getHostContext();
  if (ctx) applyContext(ctx);
  showState("loading", "Awaiting financial plan…");
});
