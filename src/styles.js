/**
 * Dashboard CSS styles.
 *
 * A single CSS string injected via `<style>` at render time. Uses CSS custom
 * properties provided by the MCP host (colors, fonts, border radii) with
 * hard-coded fallback values so the dashboard is readable in any context.
 *
 * Consumed by `render.js` (inlined into the HTML string) and `app.js`
 * (for the loading / error / empty state templates).
 */

export const STYLES = `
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
