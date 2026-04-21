# Lever MCP — Plan

## Architecture Principle
Tools and interactive dashboards are built separately and stay decoupled.
- **Tools** handle computation, data retreival and data writes. They work without any UI.
- **Dashboards** (MCP App resources) consume tool output and render interactive views.
- **Prompts** (MCP Prompts primitive) are conversation scripts — they return structured
  instructions that tell Claude what to ask the user and what tools to call next. No
  computation happens inside a prompt.

---

## MCP Primitives in use
- **Tools** — callable functions, return data or confirmation
- **Resources** — interactive UI views (dashboards)
- **Prompts** — conversation templates / guided workflows

---

## Prompts (conversation scripts)

### /onboarding
Type: MCP Prompt

Returns a multi-step conversation script that instructs Claude to:
1. Introduce the app and explain what data it needs
2. Collect structured account data (assets, liabilities, income, expenses)
3. Ask for documents: tax returns, employer benefits PDFs, pay stubs
   - For each document the user provides (as a file path), Claude reads and
     extracts the relevant data, then calls `update_plan_context` with a summary
4. Gather loose context: goals, family situation, location, job, risk tolerance,
   health considerations, family obligations
5. Call `update_plan_context` for the loose context
6. Call `update_plan` for all structured account/event data
7. Call `projection_deterministic` to generate the first forward projection

Document extraction pattern (Claude handles this natively):
- User provides file path to PDF (tax return, W-2, employer benefits guide, etc.)
- Claude reads the PDF and extracts: filing status, total income, deductions,
  employer contributions, benefit elections, etc.
- Claude calls `update_plan_context` with a concise structured summary string,
  e.g. "2025 tax return: single filer, $95k income, $6k 401k contribution,
  standard deduction, effective rate 18%"

---

## Tools (compute / data)

### update_plan_context
Type: Tool — Write

Updates the loose context section of the plan. Called by Claude after extracting
information from documents or conversation. Does not run projection. Pulls the users json plan from the database or held in the server, updates the following information into the users json of the plan and uploads it back to the database.

Input schema:
```json
{
  "context_type": "tax_return | employer_benefits | user_profile | goals | other | etc..",
  "summary": "concise extracted string"
}
```

### update_plan
Type: Tool — Write

Updates structured financial data in the plan (accounts, events, snapshots).
Automatically triggers `projection_deterministic` after writing. Projection deterministic takes plan events and accounts and does a deterministic projection forward of accoutn values

Accepts changes to:
- Financial accounts (add/update/remove assets and liabilities)
- Financial events (income, expenses, one-time cash flows, buy house, ...)
- Birthdate

### get_plan
Type: Tool — Read

Returns the full plan JSON: accounts, events, snapshots, projections, and
all loose context summaries. Used as input by dashboards and AI analysis tools. This is all just in the single json string got from the database.


### projection_deterministic
Type: Tool — Compute + Write

Runs a deterministic forward projection from today using current accounts,
events, and expected rates. Writes projection snapshots back into the plan at
intervals: end of month, end of year, 5yr, 10yr, retirement age, age 90.

Distinct from monte carlo — this is a single best-estimate path, not a
distribution. Called automatically by `update_plan` but can also be called
directly.

Implementation note: the projection logic must be a pure function —
`runProjection(planObject) → projectionSnapshots`. The tool wrapper reads from
DB, calls this function, and writes results back. The new plan.json is given back to the AI. `what_if` creates a new plan in the database, there will be a column in the database added that is 'is_primary_plan' will be a boolean flag, A what if will take the 'is_primary_plan' dupliacte it to a new non primaryt plan, make the wwhat if alterations, run the detmerinistic projections. And return the results. 

### what_if
Type: Tool — Compute (does NOT write to plan)

How it works:
1. Reads the current plan from the database
2. Make a copies plan as not a 'is_primary_plan'
3. Applies the scenario changes to the in-memory copy (same logic as `update_plan`)
4. Runs `projection_deterministic` on the new plan
5. Computes a diff between the baseline projection and the what-if projection
6. Returns the diff of the two plans including changes and results so user can compare both plans. 

This is possible because `projection_deterministic` is implemented as a pure function
that accepts a plan object and returns projection snapshots. The database-writing version
just calls this function and saves the result.

Input: Claude resolves a natural language scenario into a structured change set before
calling the tool. Examples:
- "save $5/day and invest it instead of coffee" →
  remove expense event: $150/mo coffee
  add event: $150/mo contribution to investment account
- "buy a $500k house in 2027 with 20% down" →
  add liability: $400k mortgage at current rate
  add event: monthly mortgage payment
  add asset: $500k property
  remove event: rent payment

Returns:
```json
{
  "scenario": "invest $5/day instead of coffee",
  "baseline_vs_whatif": [
    { "interval": "1yr",  "baseline_net_worth": 45000,  "whatif_net_worth": 46850,  "delta": 1850 },
    { "interval": "5yr",  "baseline_net_worth": 90000,  "whatif_net_worth": 100200, "delta": 10200 },
    { "interval": "10yr", "baseline_net_worth": 160000, "whatif_net_worth": 185400, "delta": 25400 },
    { "interval": "retirement", ... }
  ],
  "summary": "In 1 year you would save $1,850 more. In 10 years your investment account would be $25,400 larger."
}
```

The `summary` field is written by Claude after seeing the diff numbers — it's a
human-readable interpretation, not a calculation.

### find_financial_opportunities
Type: Tool — AI Analysis (internally calls `what_if` in a loop)

How it works:
1. Calls `get_plan` to read current accounts, events, and loose context
2. Sends all of it to Claude with a prompt: "Generate 10-20 financial opportunity
   candidates for this person. For each, describe the scenario as a change set."
3. For each candidate opportunity, calls `what_if` with the scenario change set
4. Collects all the diffs and sorts by 10-year net worth delta
5. Returns the ranked list

This means `find_financial_opportunities` is essentially:
```
opportunities = claude.generate_candidates(plan)
for opp in opportunities:
    opp.impact = what_if(opp.scenario_change_set)
return sort_by_impact(opportunities)
```

Categories Claude scans for candidates: government programs, tax strategy,
employer benefits not being utilized, scholarship/grant eligibility,
debt payoff order optimization, insurance gaps, savings rate improvements,
Roth conversion windows, HSA maximization, refinancing opportunities.

### monte_carlo
Type: Tool — Compute (does NOT write to plan)

Runs N simulations on the plan with randomized return rates and inflation
drawn from configurable distributions. Returns percentile outcomes (10th,
25th, 50th, 75th, 90th) at each projection snapshot interval.

Input parameters: number of simulations, return rate distribution
(mean + std dev per asset class), inflation distribution, sequence-of-returns
shock probability.

---

## Dashboards (MCP App Resources / Interactive UI)

### /get_plan_dashboard
Displays the current plan. Sections:
- Net worth summary (current)
- Net worth over time graph (historical snapshots + deterministic projection)
- Account breakdown (assets vs liabilities, pie chart)
- Upcoming financial events timeline
- Loose context summaries (collapsible, shows what Claude knows about the user)

### /what_if_dashboard
Side-by-side comparison of current plan vs a what-if scenario.
- User can type a scenario description and trigger `what_if`
- Shows net worth delta at each projection interval
- Highlights where paths diverge

### /financial_opportunities_dashboard
Card-based view of opportunities returned by `find_financial_opportunities`.
Each card shows:
- Opportunity name and category
- Estimated savings or additional income
- Projected net worth impact (from what_if)
- Action: Keep (to explore further) or Dismiss

User can dismiss cards to remove them from the list. Kept cards can be
expanded to show detail and next steps.

### /monte_carlo_dashboard
Parameter controls + results view for monte carlo simulation.
- Sliders for return rate mean/std dev per asset class
- Inflation distribution controls
- Run simulation button (calls `monte_carlo` tool)
- Fan chart showing percentile outcome bands over time
- Probability of reaching retirement goal display

---

## Plan JSON Structure

### Structured data (source of truth for projections)
```
accounts:
  assets:    [ { id, name, type, current_value, expected_return_rate } ]
  liabilities: [ { id, name, type, balance, interest_rate, monthly_payment } ]

events:
  [ { id, name, type (income|expense|transfer|one_time), amount,
      frequency, start_date, end_date, linked_account } ]

snapshots:
  [ { date, account_id, value } ]   -- historical actuals

projections:
  [ { generated_at, type (deterministic|monte_carlo), snapshots:
      [ { interval, date, net_worth, accounts: [...] } ] } ]

birthdate: YYYY-MM-DD
```

### Loose context (concise strings, written by Claude after document/conversation extraction)
```
context:
  [ { type, year?, summary } ]
```

Examples:
- `{ type: "tax_return", year: 2025, summary: "Single filer, $95k income, ..." }`
- `{ type: "employer_benefits", summary: "HDHP plan, HSA eligible, 4% 401k match up to 6%" }`
- `{ type: "user_profile", summary: "35yo, married, 2 kids, Seattle, software engineer, moderate risk tolerance" }`
- `{ type: "goals", summary: "Retire at 55, pay for kids college, buy a cabin in 10 years" }`

---

## User Entry Points (where a new user starts)

1. Run `/onboarding` prompt — guided setup, collects everything, runs first projection
2. After onboarding, `/get_plan_dashboard` is the home base
3. From the dashboard, user can explore what-if, opportunities, or monte carlo
