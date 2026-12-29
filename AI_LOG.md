# AI Usage Log — SAR Insights

**Author:** Lakshya Agrawal  
**AI Tool:** OpenAI Codex  
**Project:** Logistics Business Intelligence & Sales Operations Platform

## 1. My approach to AI-assisted development

I approached this assignment as a product development exercise, with particular emphasis on data reliability, business usefulness and maintainability.

I used AI extensively for implementation, data analysis, testing and documentation while directing the product requirements, feature prioritisation and verification process.

My development process followed five stages:

- Understanding the business problem and defining the implementation approach.
- Investigating the dataset and establishing cleaning rules.
- Building the core dashboard, data quality report and CRM.
- Evaluating the product and identifying opportunities to differentiate it.
- Reviewing the deployed application and requesting multiple verification passes.

One of my priorities was ensuring that the application could explain how it arrived at its numbers.

## 2. Key prompts and development decisions

*The following prompts are condensed from the actual development conversation for readability.*

### Prompt 1 — Architecture and implementation planning

> Before we start implementing, explain your understanding of the assignment, how you would approach it, the implementation steps and the estimated effort.

**Objective:** Establish the scope and architecture before committing to implementation.

**Outcome:** The assignment was broken down into data engineering, business intelligence and CRM components. The initial proposal included Next.js and Pandas. During implementation, Codex simplified the architecture to Python and client-side JavaScript, given the relatively small dataset and deployment requirements.

### Prompt 2 — Data processing and publication

> Use the supplied shipment dataset to complete the application. Publish the dashboard with the relevant business fields while excluding customer names and the original CSV.

**Objective:** Build a functional public demonstration while limiting unnecessary exposure of customer information.

**Outcome:** A reproducible cleaning pipeline was created, preserving the original dataset separately and generating a processed snapshot with an accompanying audit trail.

### Prompt 3 — Product differentiation

> What standout features have we integrated? Let's implement Ask SAR, redesign the interface and introduce automated executive insights.

**Objective:** Make the application more useful for leadership reviews and everyday decision-making.

**Outcome:** Three additional capabilities were introduced:

- Natural-language shipment analytics through Ask SAR.
- Automated identification of financial and operational risks.
- A redesigned interface prioritising executive decision-making.

Ask SAR uses deterministic calculations and a local query parser to keep supported answers consistent with dashboard figures.

### Prompt 4 — Deployment verification

> I cannot see the changes. The UI looks the same, and I cannot find Ask SAR.

**Objective:** Investigate the discrepancy between the reported deployment and my actual experience.

**Outcome:** The deployment was investigated, asset versioning was introduced, and a direct link to Ask SAR was implemented and tested.

### Prompt 5 — Comprehensive quality assurance

> Check the project three times and verify that every requested functionality is present and working. Make sure nothing required has been left unimplemented.

**Objective:** Conduct a final review against the original assignment requirements.

**Outcome:** Three verification passes were conducted covering financial accuracy, application functionality and the production deployment.

---

## 3. Where AI got things wrong

### Issue 1 — Incorrect chart labels

**Problem:** The monthly performance chart displayed long decimal values instead of month names.

**Detection:** Reviewing the rendered dashboard screenshot during browser testing exposed the incorrect labels.

**Root cause:** The implementation used the same property name, `m`, for both month and margin. Combining the objects overwrote the month value.

**Resolution:** Separate properties were introduced, followed by verification of all three monthly labels.

**Learning:** Correct underlying calculations do not guarantee correct visualisation. Rendered outputs require independent inspection.

### Issue 2 — Misleading natural-language query results

**Problem:** Ask SAR could silently ignore an unsupported geographical location.

For example:

> What is the revenue in Goa?

Because Goa was absent from the dataset, the query could return company-wide revenue, creating a misleading result.

**Resolution:** Location validation was added to reject unsupported geographical queries.

This correction introduced another issue involving cancellation-related questions, which was subsequently identified and fixed through regression testing.

**Learning:** An analytics assistant must communicate its limitations clearly. A plausible but incorrect financial answer is particularly dangerous in a business intelligence application.

### Issue 3 — Deployment inconsistency

**Problem:** AI reported that the redesigned application had been successfully deployed. However, when I opened the application, the previous interface was still visible.

**Investigation:** The server was returning the updated HTML, and caching headers permitted older assets to be reused for up to ten minutes.

**Resolution:** Asset versioning was implemented, and the deployed experience was tested again using a fresh browser session.

**Learning:** A successful deployment pipeline alone does not establish that the end user can access the latest functionality.

### Issue 4 — CRM storage reliability

**Problem:** The initial implementation assumed that browser storage would always be available and contain valid data.

**Detection:** Code review and malformed-storage testing identified scenarios where invalid saved data could prevent the application from functioning correctly.

**Resolution:** Storage validation, error handling and safe fallback behaviour were implemented.

**Learning:** Features that work under normal conditions must also handle corrupted or unavailable data gracefully.

---

## 4. Independent validation and quality assurance

I requested three separate verification passes to reduce the possibility of accepting incorrect AI-generated results.

### Financial reconciliation

| Metric | Before cleaning | After cleaning |
|---|---:|---:|
| Records | 1,530 | 1,385 |
| Revenue | ₹37.15 Cr | ₹36.14 Cr |
| Gross profit | ₹5.31 Cr | ₹5.13 Cr |

The financial calculations were independently reconstructed using SQLite and compared against the Python processing pipeline, using the same documented exchange-rate assumptions.

### Functional verification

| Validation | Result |
|---|---|
| Individual active shipment records | 1,385 verified |
| Data quality audit references | 644 verified |
| KPI filter selections | 83 passed |
| Ask SAR regression tests | 13 passed |
| Responsive layout checks | 24 passed |
| CRM stage transitions | Passed |
| Data persistence after reload | Passed |
| Production deployment verification | Passed |

The automated checks were retained in the repository for reproducibility.

## 5. Limitations and business assumptions

Several decisions require business confirmation before production adoption:

- Exchange rates were inferred from the supplied dataset.
- Ambiguous booking dates require confirmation from the originating branches.
- Suspicious financial outliers were retained and flagged to avoid silently altering genuine business transactions.
- Ask SAR supports a defined set of natural-language queries.
- CRM persistence is browser-local, with a production authentication and database approach documented separately.

## 6. Final reflection

The most valuable part of this exercise was understanding where AI-generated implementations require additional scrutiny.

AI significantly accelerated development, but it also introduced subtle errors in data presentation, query interpretation and application reliability.

My biggest takeaway was that the quality of an AI-assisted product depends heavily on how effectively its requirements are defined, its outputs are challenged and its results are independently verified.

For a business intelligence application, trust in the numbers is ultimately more important than the number of features delivered.
