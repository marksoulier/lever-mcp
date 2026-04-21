/**
 * Lever event schema loader and query helpers.
 *
 * Reads `event_schema.json` at startup and exposes three exports:
 *
 * - `eventList`      — compact array of `{ type, display_name, description }` for the
 *                      20 user-facing event types; used by `get_event_schema` overview.
 * - `getEventSchema` — looks up any event type (including hidden ones) by key and
 *                      returns a stripped schema object, or `null` if unknown.
 * - `supported`      — full stripped schema objects for the 20 displayed events.
 *
 * "Stripped" means: editable, user-visible parameters only, trimmed to
 * `{ type, display_name, units, default, advanced? }`.
 */

import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(__dirname, "event_schema.json"), "utf8"));

function stripParams(params) {
  return params
    .filter((p) => p.editable !== false && !p.do_not_display_to_user)
    .map((p) => ({
      type: p.type,
      display_name: p.display_name,
      units: p.parameter_units,
      default: p.default,
      ...(p.advanced_option ? { advanced: true } : {}),
    }));
}

function stripEvent(ev) {
  const out = {
    type: ev.type,
    display_name: ev.display_type,
    description: ev.description,
    can_recur: ev.can_be_reocurring,
    parameters: stripParams(ev.parameters ?? []),
  };
  if (ev.updating_events?.length) {
    out.updating_events = ev.updating_events
      .filter((u) => u.display_event !== false || true) // include all sub-events so AI knows they exist
      .map((u) => ({
        type: u.type,
        display_name: u.display_type,
        description: u.description,
        parameters: stripParams(u.parameters ?? []),
      }));
  }
  return out;
}

// Supported = display_event: true at top level
const supported = raw.events.filter((e) => e.display_event === true).map(stripEvent);

// Full map for per-type lookup (includes hidden events the AI might need to reference)
const allByType = Object.fromEntries(
  raw.events.map((e) => [e.type, stripEvent(e)])
);

// Compact list: just type + display_name + one-line description for the overview
export const eventList = supported.map((e) => ({
  type: e.type,
  display_name: e.display_name,
  description: e.description,
}));

export function getEventSchema(type) {
  return allByType[type] ?? null;
}

export { supported };
