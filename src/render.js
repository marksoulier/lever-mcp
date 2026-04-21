/**
 * Dashboard HTML renderer.
 *
 * Exports a single pure function `renderDashboard(data)` that converts a plan
 * data object into an HTML string. The result is set directly as `innerHTML`
 * on the root element — no virtual DOM or framework involved.
 *
 * Input shape:
 * ```js
 * {
 *   plan_name: string,
 *   plan_data: { events, envelopes, inflation_rate, birth_date },
 *   current_balances: { [accountName]: number }
 * }
 * ```
 *
 * The function is intentionally stateless and side-effect-free; it can be unit
 * tested by calling it with a fixture and asserting on the returned string.
 */

import { STYLES } from "./styles.js";
import {
  fmt,
  fmtDate,
  paramVal,
  escHtml,
  eventColorClass,
  shortEventType,
} from "./helpers.js";

/**
 * Renders the full financial dashboard HTML for the given plan data.
 * Returns an HTML string ready to be assigned to `element.innerHTML`.
 */
export function renderDashboard(data) {
  const { plan_name, plan_data } = data;
  const { events = [], envelopes = [], inflation_rate, birth_date } = plan_data;

  const regularAccounts = envelopes.filter((e) => e.account_type === "regular");
  const balances = data.current_balances ?? {};

  let assets = 0;
  let debt = 0;
  for (const env of regularAccounts) {
    const bal = Number(balances[env.name] ?? 0);
    if (env.category === "Debt") debt += bal;
    else assets += bal;
  }
  const netWorth = assets + debt; // debt values are already negative

  const topEvents = events.filter((e) => e.hide === false);

  return `
    <style>${STYLES}</style>

    <div class="plan-header">
      <div class="plan-title">${escHtml(plan_name ?? "Financial Plan")}</div>
      <div class="plan-meta">
        ${birth_date ? `<span>Born ${fmtDate(birth_date)}</span>` : ""}
        ${inflation_rate != null ? `<span>Inflation ${(inflation_rate * 100).toFixed(1)}%/yr</span>` : ""}
        ${events.length ? `<span>${events.length} life event${events.length !== 1 ? "s" : ""}</span>` : ""}
      </div>
    </div>

    <div class="networth-banner">
      <div class="nw-item">
        <div class="nw-label">Net Worth</div>
        <div class="nw-value ${netWorth >= 0 ? "positive" : "negative"}">${fmt(netWorth)}</div>
      </div>
      <div class="nw-item">
        <div class="nw-label">Assets</div>
        <div class="nw-value positive">${fmt(assets)}</div>
      </div>
      ${debt !== 0 ? `
      <div class="nw-item">
        <div class="nw-label">Debt</div>
        <div class="nw-value negative">${fmt(Math.abs(debt))}</div>
      </div>` : ""}
    </div>

    ${regularAccounts.length ? `
    <div class="section">
      <div class="section-title">Accounts</div>
      <div class="accounts-grid">
        ${regularAccounts.map((env) => {
          const bal = Number(balances[env.name] ?? 0);
          const cls = bal < 0 ? "negative" : bal > 0 ? "positive" : "neutral";
          return `
          <div class="account-card">
            <div class="account-category">${escHtml(env.category)}</div>
            <div class="account-name">${escHtml(env.name.replace(" (Demo Account)", ""))}</div>
            <div class="account-balance ${cls}">${fmt(bal)}</div>
            ${env.rate ? `<div class="account-rate">${(env.rate * 100).toFixed(1)}% · ${escHtml(env.growth)}</div>` : ""}
          </div>`;
        }).join("")}
      </div>
    </div>` : ""}

    ${topEvents.length ? `
    <div class="section">
      <div class="section-title">Life Events</div>
      <div class="events-list">
        ${topEvents.map((ev) => {
          const start = paramVal(ev.parameters, "start_time");
          const end = paramVal(ev.parameters, "end_time");
          const colorCls = eventColorClass(ev.type);
          const badge = shortEventType(ev.type);

          const dateStr = start
            ? end
              ? `${fmtDate(start)} – ${fmtDate(end)}`
              : `From ${fmtDate(start)}`
            : "";

          const salary = paramVal(ev.parameters, "salary");
          const wage = paramVal(ev.parameters, "hourly_wage");
          const amount = paramVal(ev.parameters, "amount");
          const payment = paramVal(ev.parameters, "payment");

          let figure = "";
          if (salary) figure = `${fmt(salary)}/yr`;
          else if (wage) figure = `${fmt(wage)}/hr`;
          else if (amount) figure = fmt(amount);
          else if (payment) figure = `${fmt(payment)}/period`;

          return `
          <div class="event-card">
            <div class="event-dot ${colorCls}"></div>
            <div class="event-body">
              <div class="event-title-row">
                <span class="event-title">${escHtml(ev.title)}${figure ? ` · ${figure}` : ""}</span>
                ${dateStr ? `<span class="event-dates">${escHtml(dateStr)}</span>` : ""}
              </div>
              ${ev.description ? `<div class="event-desc">${escHtml(ev.description)}</div>` : ""}
              <span class="event-badge">${escHtml(badge)}</span>
              ${ev.updating_events?.length ? `
                ${ev.updating_events.map((ue) => `
                  <div class="event-desc" style="margin-top:6px; padding-left:8px; border-left:2px solid var(--color-border-primary,#2a2a2a)">
                    ↳ ${escHtml(ue.title)}
                  </div>`).join("")}
              ` : ""}
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>` : ""}
  `;
}
