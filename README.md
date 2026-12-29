# SAR Insights

[Open the dashboard](https://prawl4621.github.io/sar-freight-insights/) · [AI log](AI_LOG.md)

The snapshot covers September–November 2026 bookings. Start with **Exceptions** for the 175 unpaid invoices aged over 60 days (₹4,73,83,600.28 in job revenue) and 18 delivered jobs missing an invoice (₹41,10,500). Revenue is a proxy for exposure because the file has no partial payment amounts.

## Run locally

Clone the repository, enter its directory and run `python3 -m http.server 8000 --bind 127.0.0.1`. Visit http://127.0.0.1:8000. No package installation, account or API key required.

The snapshot is included. To rebuild and verify with the assignment CSV, use Python 3.10+ from the repository root.

```sh
python3 prepare.py "/path/to/shipments.csv"
python3 verify.py "/path/to/shipments.csv"
git diff --stat
```

The raw file stays outside Git. The public snapshot contains business figures, job IDs, branches and salespeople. It omits customer names and routes. Use the original assignment file only. This is a fixed-schema, trusted extract with period-specific rules. Review the output before publishing another extract. Pages serves the root of main.

## Reading the figures

**Data quality** is the complete report. Expand each issue for source line numbers, examples, decisions and branch follow-up. The report always covers the full file. All four analytics screens share the six filters. Reset restores the complete population.

| Scope | Rows | Revenue (₹) | Gross profit (₹) |
|---|---:|---:|---:|
| Original at common FX | 1,530 | 37,14,88,559.31 | 5,31,21,329.42 |
| After exact repeats | 1,500 | 36,37,08,359.41 | 5,15,66,199.45 |
| After cancellations | 1,385 | 36,13,54,159.41 | 5,13,16,999.45 |

- Currency conversion precedes both totals. Adding raw amounts across currencies has no coherent unit. At ₹83/USD and ₹22.60/AED, foreign revenue closely reproduces the ₹10 increments typical of INR rows. These are inferred snapshot assumptions, pending finance approval. Round each line's revenue and cost to paise, then subtract.
- Include bookings and in-transit jobs, even before invoicing. This is booked business, not a statutory revenue statement. All cancellations leave the active population, including ten carrying value. GP percentage is aggregate GP divided by aggregate revenue.
- Keep the 20 losses. Nine extreme ratios contribute a net loss of ₹22,79,490. Confirm the amounts before changing any digits. Overlapping flags count once in the queue.
- Booking dates use day first when ambiguous. 45 unique rows admit two plausible readings under the period and chronology checks. Monthly and owner splits are provisional. Zone and name corrections redistribute results without changing totals.
- Average collection time is 19,154 calendar days divided by 449 paid jobs (42.7 days). Blanks mean open if invoiced. Age at 15 December 2026, the latest invoice and payment date. No credit terms are provided. Exactly 60 days does not qualify. An absent invoice before delivery alone is not an exception.
- SQLite independently reconstructs the totals and checks paid intervals and exception counts. For a browser smoke test, change each filter, reset, switch rankings, inspect a source row, create an overdue enquiry, reload, then move it to Won and check Closed.

## Design and production path

Python standard library preprocessing plus static HTML, CSS and JavaScript keep this small snapshot reproducible and cheap to host. Browser aggregation avoids a server for 1,385 jobs. New files require a rebuild. Large tables scroll horizontally on phones.

Enquiries live in localStorage for the current browser and origin. Use sample contacts only. Clearing site data removes them. Other tabs may overwrite changes. Open stages are New and Quoted. Won and Lost leave follow-up lists. Dates use the device's local calendar.

For production use Supabase Auth and PostgreSQL. Require sign-in, default owner_id to auth.uid(), and enforce row-level security for authenticated users with owner_id = auth.uid() for reads, updates and deletes, plus the same WITH CHECK for inserts and updates. Keep privileged credentials server-side. Test isolation with two users. Move shipment access behind authentication too.

With another week I would reconcile FX and outliers with finance, request employee and branch master IDs, add signed-off import previews and recurring validation, and ship authenticated multi-device enquiries with change history.

## Ask SAR and executive briefing

Open Ask SAR from the top bar. It uses a local, rule-based English query parser and the same integer-paise data as the dashboard. No hosted LLM or API key is involved. Try “Which branch has the highest margin?”, “Unpaid invoices above ₹2 lakh in West” or “Why did revenue change in November?”. Expand matching jobs for evidence or inspect the branch contribution table for monthly revenue changes.

Each question starts from the six dashboard filters. The exception search, exception category and CRM records are separate. Clear the month filter for trends. The parser supports a limited vocabulary and can miss unsupported qualifiers. Check the displayed scope, especially for complex questions. It cannot determine business causes or forecast results. Run `node check-answers.cjs` for regression checks.

The overview briefing recalculates exposure, billing gaps, losses and the revenue leader on each filter change. Select a risk to inspect the underlying jobs. The September–November comparison appears only when both months have revenue.

## Repeat the browser review

Run `npm install --no-save --package-lock=false playwright`, then `npx playwright install chromium` and `node browser-test.cjs`. To exercise Pages, run `node browser-test.cjs https://prawl4621.github.io/sar-freight-insights/`. Playwright launches a disposable profile. The tests add synthetic enquiries in that profile only. They verify KPI scopes, rankings, drill-downs, audit evidence, exception CSV content, Ask SAR examples, CRM lifecycle, mobile widths and the direct link.

Click a zone, branch or salesperson name in a ranking to narrow the dashboard. Use Reset to restore the full dataset. Export CSV downloads only exceptions shown after filters, category and search. The export uses full INR figures.
