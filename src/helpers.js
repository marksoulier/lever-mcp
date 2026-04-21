/**
 * Dashboard formatting and categorization helpers.
 *
 * Pure utility functions used by `render.js` to format values for display
 * and map raw event type keys to visual categories.
 *
 * - `fmt(n)`               — formats a number as USD currency (no decimals)
 * - `fmtDate(d)`           — formats an ISO date string as "Mon D, YYYY"
 * - `paramVal(params, t)`  — finds a parameter value by type key
 * - `escHtml(str)`         — XSS-safe HTML entity escaping
 * - `eventColorClass(t)`   — maps an event type to a CSS dot color class
 * - `shortEventType(t)`    — maps an event type key to a human-readable label
 */

export function fmt(n) {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function paramVal(params, type) {
  return params?.find((p) => p.type === type)?.value;
}

export function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function eventColorClass(type) {
  if (["get_job", "get_wage_job", "freelance_income", "one_time_income"].includes(type))
    return "income";
  if (["monthly_budgeting", "payment_schedule", "buy_house", "one_time_expense"].includes(type))
    return "expense";
  if (["declare_accounts"].includes(type)) return "declare";
  if (["invest_in_index_fund", "invest_in_stock", "invest_in_bond"].includes(type))
    return "retirement";
  return "transfer";
}

export function shortEventType(type) {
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
