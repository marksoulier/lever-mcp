/**
 * MCP tool response helpers and plan utilities.
 *
 * Provides:
 * - `err(msg)` — builds a standard MCP error response
 * - `ok(data)` — builds a standard MCP success response; objects are JSON-stringified
 * - `nextEventId(events)` — returns the next available integer ID for a plan event array
 */

/**
 * Builds an MCP error response with `isError: true`.
 */
export function err(msg) {
  return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
}

/**
 * Builds an MCP success response. Objects are pretty-printed as JSON.
 */
export function ok(data) {
  return {
    content: [
      {
        type: "text",
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

/**
 * Returns `max(existing ids) + 1`, or `1` if the events array is empty.
 */
export function nextEventId(events) {
  if (!events?.length) return 1;
  return Math.max(...events.map((e) => e.id ?? 0)) + 1;
}
