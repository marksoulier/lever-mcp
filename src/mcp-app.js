import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

// ── helpers ──────────────────────────────────────────────────────────────────

function fmt(n) {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function paramVal(params, type) {
  return params?.find((p) => p.type === type)?.value;
}

// ── CSS ───────────────────────────────────────────────────────────────────────

const STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: var(--font-sans, system-ui, sans-serif);
    background: var(--color-background-primary, #0f0f0f);
    color: var(--color-text-primary, #f0f0f0);
    font-size: var(--font-text-sm-size, 14px);
    min-height: 100vh;
  }

  #root {
    padding: 20px;
    max-width: 900px;
    margin: 0 auto;
  }

  .loading, .error, .empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: var(--color-text-secondary, #888);
    font-size: var(--font-text-md-size, 16px);
  }

  .error { color: var(--color-error, #ff6b6b); }

  /* ── Header ── */
  .plan-header {
    margin-bottom: 24px;
  }
  .plan-title {
    font-size: var(--font-heading-xl-size, 24px);
    font-weight: 700;
    color: var(--color-text-primary, #f0f0f0);
    margin-bottom: 6px;
  }
  .plan-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    color: var(--color-text-secondary, #888);
    font-size: var(--font-text-xs-size, 12px);
  }
  .plan-meta span { display: flex; align-items: center; gap: 4px; }

  /* ── Section ── */
  .section { margin-bottom: 28px; }
  .section-title {
    font-size: var(--font-heading-sm-size, 14px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-text-secondary, #888);
    margin-bottom: 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--color-border-primary, #2a2a2a);
  }

  /* ── Account Cards ── */
  .accounts-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 12px;
  }
  .account-card {
    background: var(--color-background-secondary, #1a1a1a);
    border: 1px solid var(--color-border-primary, #2a2a2a);
    border-radius: var(--border-radius-lg, 10px);
    padding: 14px 16px;
  }
  .account-category {
    font-size: var(--font-text-xs-size, 11px);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--color-text-tertiary, #666);
    margin-bottom: 4px;
  }
  .account-name {
    font-size: var(--font-text-sm-size, 13px);
    color: var(--color-text-primary, #f0f0f0);
    font-weight: 500;
    margin-bottom: 10px;
    line-height: 1.3;
  }
  .account-balance {
    font-size: var(--font-text-lg-size, 18px);
    font-weight: 700;
  }
  .account-balance.positive { color: var(--color-success, #4ade80); }
  .account-balance.negative { color: var(--color-error, #ff6b6b); }
  .account-balance.neutral  { color: var(--color-text-primary, #f0f0f0); }
  .account-rate {
    margin-top: 4px;
    font-size: var(--font-text-xs-size, 11px);
    color: var(--color-text-tertiary, #666);
  }

  /* ── Net Worth Banner ── */
  .networth-banner {
    background: var(--color-background-secondary, #1a1a1a);
    border: 1px solid var(--color-border-primary, #2a2a2a);
    border-radius: var(--border-radius-lg, 10px);
    padding: 16px 20px;
    display: flex;
    gap: 32px;
    flex-wrap: wrap;
    margin-bottom: 24px;
  }
  .nw-item {}
  .nw-label {
    font-size: var(--font-text-xs-size, 11px);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--color-text-secondary, #888);
    margin-bottom: 4px;
  }
  .nw-value {
    font-size: var(--font-text-xl-size, 20px);
    font-weight: 700;
  }
  .nw-value.positive { color: var(--color-success, #4ade80); }
  .nw-value.negative { color: var(--color-error, #ff6b6b); }

  /* ── Events ── */
  .events-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .event-card {
    background: var(--color-background-secondary, #1a1a1a);
    border: 1px solid var(--color-border-primary, #2a2a2a);
    border-radius: var(--border-radius-md, 8px);
    padding: 12px 16px;
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .event-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-top: 5px;
    flex-shrink: 0;
  }
  .event-dot.income      { background: var(--color-success, #4ade80); }
  .event-dot.expense     { background: var(--color-error, #ff6b6b); }
  .event-dot.transfer    { background: var(--color-info, #60a5fa); }
  .event-dot.declare     { background: var(--color-text-tertiary, #666); }
  .event-dot.retirement  { background: #c084fc; }

  .event-body { flex: 1; min-width: 0; }
  .event-title-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
  }
  .event-title {
    font-weight: 600;
    font-size: var(--font-text-sm-size, 14px);
    color: var(--color-text-primary, #f0f0f0);
  }
  .event-dates {
    font-size: var(--font-text-xs-size, 11px);
    color: var(--color-text-tertiary, #666);
    white-space: nowrap;
  }
  .event-desc {
    margin-top: 2px;
    font-size: var(--font-text-xs-size, 12px);
    color: var(--color-text-secondary, #888);
  }
  .event-badge {
    display: inline-block;
    padding: 1px 7px;
    border-radius: 99px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.04em;
    margin-top: 6px;
    background: var(--color-background-tertiary, #252525);
    color: var(--color-text-secondary, #888);
  }
`;

// ── Category helpers ──────────────────────────────────────────────────────────

function eventColorClass(type) {
  if (["get_job", "get_wage_job", "freelance_income", "one_time_income"].includes(type)) return "income";
  if (["monthly_budgeting", "payment_schedule", "buy_house", "one_time_expense"].includes(type)) return "expense";
  if (["declare_accounts"].includes(type)) return "declare";
  if (["invest_in_index_fund", "invest_in_stock", "invest_in_bond"].includes(type)) return "retirement";
  return "transfer";
}

function shortEventType(type) {
  const map = {
    get_job: "Salary",
    get_wage_job: "Hourly Job",
    freelance_income: "Freelance",
    one_time_income: "One-time Income",
    monthly_budgeting: "Monthly Budget",
    payment_schedule: "Payment",
    buy_house: "Real Estate",
    one_time_expense: "One-time Expense",
    declare_accounts: "Account Setup",
    invest_in_index_fund: "Index Fund",
    invest_in_stock: "Stock",
    invest_in_bond: "Bond",
    reoccurring_raise: "Raise",
  };
  return map[type] ?? type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Render ────────────────────────────────────────────────────────────────────

function renderDashboard(data) {
  const { plan_name, plan_data } = data;
  const { events = [], envelopes = [], inflation_rate, birth_date } = plan_data;

  // Split envelopes into regular (balance-bearing) and tax accounts
  const regularAccounts = envelopes.filter((e) => e.account_type === "regular");

  // Compute balances: use current_balances if available
  const balances = data.current_balances ?? {};

  // Net worth: sum of regular account balances where category !== "Debt"
  let assets = 0;
  let debt = 0;
  for (const env of regularAccounts) {
    const bal = Number(balances[env.name] ?? 0);
    if (env.category === "Debt") debt += bal;
    else assets += bal;
  }
  const netWorth = assets + debt; // debt is negative

  // Filter top-level events (exclude nested updating_events shown inline)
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

          // Pick a headline financial figure if present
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

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── App setup ─────────────────────────────────────────────────────────────────

const root = document.getElementById("root");

function showState(type, msg) {
  root.innerHTML = `<style>${STYLES}</style><div class="${type}">${escHtml(msg)}</div>`;
}

const app = new App({ name: "Lever Financial Dashboard", version: "1.0.0" });

// Handle host context (theme, fonts, safe areas)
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
  // structured content is the preferred path
  const data = result.structuredContent;
  if (data?.plan_data) {
    root.innerHTML = renderDashboard(data);
    return;
  }
  // fallback: try parsing text content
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

// Connect
app.connect().then(() => {
  const ctx = app.getHostContext();
  if (ctx) applyContext(ctx);
  showState("loading", "Awaiting financial plan…");
});
