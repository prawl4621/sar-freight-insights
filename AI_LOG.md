# AI usage

OpenAI Codex generated the pipeline, app, checks and documentation. Claude was not used. The user supplied the brief, CSV and publication scope. The following are condensed task directions from the session, including Codex's decomposition of the broader request, not verbatim separate user prompts.

1. Interpret the SAR assignment as a BI product and propose an implementation plan.
2. Profile the supplied CSV before committing to business rules. Check duplicates, currencies, dates and branch assignments.
3. Build the filtered dashboard, row-level quality report and persistent enquiry workflow in one session.
4. Publish without the raw CSV or customer names, then verify the demo and financial calculations.

## Corrections during the build

- The first chart used m for both the month and margin. A desktop screenshot showed long decimals where Sep, Oct and Nov should be. The stats object spread had overwritten the month. The chart now stores month separately.
- The first implementation read localStorage unconditionally at startup. Code review showed that denied storage or malformed JSON would prevent even the dashboard from rendering. The loader now catches those errors and disables enquiry editing to avoid overwriting unreadable data.

The initial proposal suggested Next.js and Pandas. For this small fixed snapshot Codex chose static JavaScript and standard-library Python to simplify deployment. Inferred exchange rates and ambiguous dates still require business confirmation.

5. Add Ask SAR, a UI redesign and automated executive insights. Codex implemented local intent matching with computed answers. The browser test found that a closed question dialog retained result rows in the DOM, inflating automated table counts on other pages. Clearing the dialog on close isolates its results.
