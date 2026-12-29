const { jobs, issues, bridge } = snapshot;
const pages = [
  "Overview",
  "Regions",
  "Sales team",
  "Exceptions",
  "Data quality",
  "Enquiries",
];
const icons = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M3 21V10h4v11zm7 0V3h4v18zm7 0V7h4v14z",
  "M3 21v-3a6 6 0 0112 0v3M13 7a4 4 0 11-8 0 4 4 0 118 0M17 4q6 4 0 7M17 14q5 1 4 7",
  "M12 3 2 21h20z M12 10v5m0 2v1",
  "M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6",
  "M3 4h18v14H9l-6 4zM7 9h10M7 13h6",
];
const $ = (s) => document.querySelector(s);
const fmt = (n) => n.toLocaleString("en-IN");
const cash = (n) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const short = (n) =>
  Math.abs(n) >= 1e9
    ? "₹" + (n / 1e9).toFixed(2) + " Cr"
    : Math.abs(n) >= 1e7
      ? "₹" + (n / 1e7).toFixed(2) + " L"
      : Math.abs(n) >= 1e5
        ? "₹" + (n / 1e5).toFixed(1) + "K"
        : cash(n);
const unique = (a, k) => [...new Set(a.map((x) => x[k]))].sort();
const months = ["Sep", "Oct", "Nov"];
const options = (arr, val) =>
  arr
    .map((x) => `<option ${val === x ? "selected" : ""}>${x}</option>`)
    .join("");
const fields = {
  month: "Month",
  zone: "Zone",
  branch: "Branch",
  owner: "Salesperson",
  mode: "Mode",
  direction: "Direction",
};
let page = 0,
  filters = {},
  rank = "r",
  tag = "",
  query = "";
function go(i) {
  page = i;
  $("nav").innerHTML = pages
    .map(
      (p, j) =>
        `<button class="${i === j ? "active" : ""}" onclick="go(${j})"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="${icons[j]}"/></svg>${p}</button>`,
    )
    .join("");
  render();
  window.scrollTo(0, 0);
}
function filterBy(k, v) {
  filters[k] = v;
  if (k === "zone") filters.branch = "";
  if (
    k === "branch" &&
    v &&
    filters.zone &&
    !jobs.some((x) => x.zone === filters.zone && x.branch === v)
  )
    filters.zone = "";
  render();
}
function filterBar() {
  return (
    '<section class="filters">' +
    Object.entries(fields)
      .map(([k, label]) => {
        const source =
          k === "branch" && filters.zone
            ? jobs.filter((x) => x.zone === filters.zone)
            : jobs;
        return `<label>${label}<select onchange="filterBy('${k}',this.value)"><option value="">All</option>${options(k === "month" ? months : unique(source, k), filters[k])}</select></label>`;
      })
      .join("") +
    '<button class="link" onclick="filters={};tag=query=\'\';render()">Reset</button></section>'
  );
}
function stats(a) {
  const paid = a.filter((x) => x.days !== null);
  const sum = (rows, k) => rows.reduce((s, x) => s + x[k], 0);
  const r = sum(a, "r"),
    g = sum(a, "g");
  return {
    r,
    g,
    n: a.length,
    p: paid.length,
    m: r ? (g / r) * 100 : null,
    d: paid.length ? sum(paid, "days") / paid.length : null,
  };
}
const dec = (x, u = "") => (x === null ? "—" : x.toFixed(1) + u);
function cards(a) {
  const { r, g, n, p, m, d } = stats(a);
  return (
    '<div class="grid">' +
    [
      ["Revenue", short(r), cash(r)],
      ["Gross profit", short(g), cash(g)],
      ["GP margin", dec(m, "%"), "GP ÷ revenue"],
      ["Active jobs", fmt(n), "Excl. cancellations"],
      ["Avg. payment", dec(d, " d"), fmt(p) + " paid invoices"],
    ]
      .map(
        ([k, v, t]) =>
          `<article><p>${k}</p><b>${v}</b><small>${t}</small></article>`,
      )
      .join("") +
    "</div>"
  );
}
function table(cols, rows) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    cols.map((c) => "<th>" + c + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function group(a, k) {
  return unique(a, k)
    .map((name) => ({ name, ...stats(a.filter((x) => x[k] === name)) }))
    .sort((x, y) => y[rank] - x[rank]);
}
function ranking(a, k, limit) {
  return table(
    [fields[k], "Jobs", "Revenue", "Gross profit", "GP %", "Avg. days"],
    group(a, k)
      .slice(0, limit)
      .map((x, i) => [
        `<small>${i + 1} &nbsp;</small> <button class="link" onclick="filterBy('${k}',this.textContent)">${x.name}</button>`,
        x.n,
        cash(x.r),
        `<span class="${x.g < 0 ? "bad" : ""}">${cash(x.g)}</span>`,
        dec(x.m, "%"),
        dec(x.d),
      ]),
  );
}
function chart(a) {
  const series = months
    .filter((m) => !filters.month || filters.month === m)
    .map((m) => ({ month: m, ...stats(a.filter((x) => x.month === m)) }));
  const max = Math.max(1, ...series.map((x) => x.r)),
    min = Math.min(0, ...series.map((x) => x.g));
  const y = (v) => 185 - (155 * (v - min)) / (max - min);
  const colors = ["#087878", "#ed8846"];
  return `<article><div class="row"><h2>Monthly performance</h2><small><i class="legend" style="background:#087878"></i>Revenue<i class="legend" style="background:#ed8846"></i>GP</small></div>
 <svg class="chart" viewBox="0 0 510 220" role="img" aria-label="Revenue and gross profit by booking month">
 ${[30, 69, 108, 147, 185, y(0)].map((h) => `<path d="M0 ${h}H510" stroke="#e5ecf5"/>`).join("")}
 ${series
   .map((s, i) => {
     let mid = ((i + 0.5) * 510) / series.length;
     return (
       [s.r, s.g]
         .map((v, j) => {
           const x = mid + (j ? 36 : -36);
           return `<rect rx="4" x="${x - 24}" y="${Math.min(y(0), y(v))}" width="48" height="${Math.abs(y(v) - y(0))}" fill="${colors[j]}"><title>${cash(v)}</title></rect><text text-anchor="middle" fill="${v < 0 && y(v) - y(0) > 16 ? "#fff" : "#10343f"}" font-size="12" x="${x}" y="${Math.min(y(v), y(0)) - 7}">${short(v)}</text>`;
         })
         .join("") +
       `<text text-anchor="middle" x="${mid}" y="209" fill="#586984" font-size="13">${s.month} 2026</text>`
     );
   })
   .join("")}</svg></article>`;
}
function overview(a) {
  const zs = group(a, "zone").sort((x, y) => y.r - x.r);
  const alerts = a.filter((x) => x.tags.length);
  return (
    briefing(a) +
    `<div class="split">${chart(a)}<article><div class="row"><h2>Revenue by zone</h2><button class="link" onclick="go(1)">Regions →</button></div>
 ${zs.map((z) => `<div class="zone"><div class="row">${z.name}<span title="${cash(z.r)}">${short(z.r)}</span></div><div class="bar"><i style="width:${(z.r / zs[0].r) * 100}%"></i></div></div>`).join("")}</article></div>
 <section><div class="row"><h2>Needs attention <span class="pill warn">${alerts.length} jobs</span></h2><button class="link" onclick="tag=query='';go(3)">All exceptions →</button></div>
 <div class="actions">${["Over 60 days", "Negative GP", "Missing invoice", "Early invoice"].map((t) => `<button onclick="tag='${t}';query='';go(3)">${t} &nbsp; <span class="bad">${a.filter((x) => x.tags.includes(t)).length}</span></button>`).join("")}</div></section>
 <section><div class="row"><h2>Top salespeople by revenue</h2><button class="link" onclick="go(2)">Sales team →</button></div>${ranking(a, "owner", 5)}</section>`
  );
}
function render() {
  const a = jobs.filter((x) =>
    Object.entries(filters).every(([k, v]) => !v || x[k] === v),
  );
  if (!page) rank = "r";
  $("main").innerHTML =
    `<header><div><h1>${["Freight overview", "Regional performance", "Sales performance", "Job exceptions", "Data quality", "Enquiry tracker"][page]}</h1><p>${page === 5 ? (blocked ? "Storage unavailable" : "Saved in this browser · Follow-ups use local time") : "Sep – Nov 2026 bookings · INR at estimated rates"}</p></div>${page === 5 ? (blocked ? "" : '<button class="primary" onclick="edit()">＋ Add enquiry</button>') : '<span class="pill">Snapshot · 15 Dec 2026</span>'}</header>` +
    (page === 5
      ? crm()
      : page === 4
        ? quality()
        : filterBar() +
          (!a.length
            ? "<section>No matching jobs. Try resetting the filters.</section>"
            : page === 3
              ? exceptions(a)
              : cards(a) +
                (page === 0
                  ? overview(a)
                  : `<section><div class="row"><h2>${page === 1 ? "Zones" : "Salespeople"}</h2><label>Rank by<select onchange="rank=this.value;render()"><option value="r">Revenue</option><option value="g" ${rank === "g" ? "selected" : ""}>Gross profit</option></select></label></div>${ranking(a, page === 1 ? "zone" : "owner")}</section>` +
                    (page === 1
                      ? "<section><h2>Branches</h2>" +
                        ranking(a, "branch") +
                        "</section>"
                      : ""))));
  if (page === 3 && a.length) showJobs(a);
}
function exceptions(a) {
  const tags = [...new Set(jobs.flatMap((x) => x.tags))];
  return `<section><div class="row"><h2>Review queue</h2><button id="download">Export CSV</button></div><p>Unpaid invoices age from issue date. A job can appear under several reasons.</p><div class="actions">${["", ...tags].map((t) => `<button class="${tag === t ? "active" : ""}" onclick="tag='${t}';render()">${t || "All"} · ${a.filter((x) => (t ? x.tags.includes(t) : x.tags.length)).length}</button>`).join("")}</div><input type="search" aria-label="Search jobs" placeholder="Search job, branch or salesperson" value="${escapeHTML(query)}"><div id="queue"></div></section>`;
}
function showJobs(a) {
  const rows = a
    .filter(
      (x) =>
        (tag ? x.tags.includes(tag) : x.tags.length) &&
        [x.job, x.branch, x.owner]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((x, y) => y.age - x.age);
  $("#queue").innerHTML = rows.length
    ? table(
        [
          "Job",
          "Reasons",
          "Branch",
          "Salesperson",
          "Revenue",
          "GP",
          "Unpaid days",
          "Booked",
          "Invoice",
          "Paid",
          "Status",
        ],
        rows.map((x) => [
          x.job,
          x.tags.join(" · "),
          x.branch,
          x.owner,
          cash(x.r),
          cash(x.g),
          x.age ?? "—",
          x.booking,
          x.invoice || "—",
          x.payment || "—",
          x.status,
        ]),
      )
    : "No matching exceptions.";
  $("#download").disabled = !rows.length;
  $("#download").onclick = () => {
    const data = [
      [
        "Job",
        "Reasons",
        "Branch",
        "Zone",
        "Salesperson",
        "Mode",
        "Direction",
        "Revenue INR",
        "GP INR",
        "Unpaid days",
        "Booking ISO",
        "Invoice DD/MM/YYYY",
        "Payment DD/MM/YYYY",
        "Status",
      ],
      ...rows.map((x) => [
        x.job,
        x.tags.join(" | "),
        x.branch,
        x.zone,
        x.owner,
        x.mode,
        x.direction,
        (x.r / 100).toFixed(2),
        (x.g / 100).toFixed(2),
        x.age ?? "",
        x.booking,
        x.invoice,
        x.payment,
        x.status,
      ]),
    ];
    const csv = data
      .map((row) =>
        row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "sar-exceptions.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  $("main input").oninput = (e) => {
    query = e.target.value;
    showJobs(a);
  };
}
function quality() {
  const explanations = {
    "Exact duplicate":
      "Keep the first identical row per job. Conflicting duplicates stop the build. Require unique job IDs at entry.",
    "Zero cancellation": "Remove from job counts. No financial impact.",
    "Cancellation with value":
      "Remove both figures from active business. Ask finance to confirm reversals or cancellation fees.",
    "Foreign amounts":
      "Convert both amounts to paise at ₹83/USD and ₹22.60/AED. These inferred rates closely restore ₹10 increments seen in INR jobs. Request the approved FX ledger.",
    "Zone mismatch":
      "Move Pune to West based on its dominant mapping. Branches should select zones from a master list.",
    "Owner variants":
      "Normalize spacing and case. Merge Priya N and Rahul S with their unique Mumbai matches provisionally. Confirm employee IDs.",
    "Reversed booking date":
      "Swap day and month when outside Sep–Nov or when only the swapped date fits both the period and invoice chronology. Require ISO dates.",
    "Ambiguous booking date":
      "Both readings fit. Retain dominant day-first convention. Confirm with branches before relying on monthly splits.",
    "Early invoice":
      "Invoice precedes booking after date checks. Keep recorded dates and amounts pending branch confirmation of advance billing.",
    "Missing invoice":
      "Keep delivered job in booked value. Ask billing to supply invoice details. No assumed ageing.",
    "Over 60 days":
      "Keep open balances. Collections should verify receipts and chase unpaid invoices older than 60 days at cutoff.",
    "Negative GP": "Keep losses. Ask pricing to verify costs and discounts.",
    "Large amount":
      "Above ₹10 lakh on either side. Keep and check source vouchers for entry errors.",
    "Extreme ratio":
      "One amount exceeds five times the other. Keep until finance confirms decimal placement.",
    "Early payment":
      "Exclude negative intervals from collection days and request corrections.",
  };
  const rows = Object.entries(bridge).map(([k, [n, r, g]]) => [
    k,
    fmt(n),
    cash(r),
    cash(g),
  ]);
  const [n, r, g] = bridge["Source at common FX"],
    [m, s, h] = bridge["Active jobs"];
  return `<section><h2>Financial reconciliation</h2><p>Full dataset · Both sides at the same estimated FX rates. Active jobs include uninvoiced bookings.</p>${table(["Stage", "Rows", "Revenue", "Gross profit"], rows.concat([["Removed", n - m, cash(r - s), cash(g - h)]]))}</section>
 <section><h2>Audit log</h2><p>Expand to inspect source rows. Counts overlap and follow deduplication except for repeats themselves. Only cancellations and repeats reduce headline totals.</p>
 ${Object.entries(issues)
   .map(
     ([k, v]) =>
       `<details><summary>${k} · ${v.length}</summary><p>${explanations[k]}</p>${v.map((x) => "<div>" + escapeHTML(x) + "</div>").join("")}</details>`,
   )
   .join("")}</section>`;
}
function escapeHTML(x) {
  return String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
const stages = ["New", "Quoted", "Won", "Lost"];
const storageKey = "sar.enquiries.v1";
let leads = [],
  scope = "All",
  blocked = false;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (
    !Array.isArray(saved) ||
    saved.some(
      (x) =>
        !x ||
        !stages.includes(x.stage) ||
        !["Sea", "Air"].includes(x.mode) ||
        ![
          "customer",
          "contact",
          "origin",
          "destination",
          "volume",
          "date",
        ].every((k) => typeof x[k] === "string" && x[k].trim()) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(x.date),
    )
  )
    throw Error("Invalid enquiry data");
  leads = saved;
} catch {
  blocked = true;
}
function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function due(x) {
  return stages.indexOf(x.stage) > 1
    ? "Closed"
    : x.date < today()
      ? "Overdue"
      : x.date === today()
        ? "Today"
        : "Upcoming";
}
function save(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    alert("Storage unavailable. Changes were not saved.");
    render();
    return false;
  }
  leads = next;
  render();
  return true;
}
function crm() {
  if (blocked)
    return "<section>Browser storage unavailable or unreadable. Enquiries are disabled to protect existing records.</section>";
  const rows = leads
    .filter((x) => scope === "All" || due(x) === scope)
    .sort((a, b) => a.date.localeCompare(b.date));
  return `<section><h2>Follow-ups · ${today()}</h2><div class="actions">${["All", "Overdue", "Today", "Upcoming", "Closed"].map((t) => `<button class="${scope === t ? "active" : ""}" onclick="scope='${t}';render()">${t} · ${leads.filter((x) => t === "All" || due(x) === t).length}</button>`).join("")}</div>
 ${
   rows.length
     ? table(
         [
           "Customer",
           "Contact",
           "Mode",
           "Route",
           "Expected volume",
           "Follow-up",
           "Stage",
           "",
         ],
         rows.map((x) => {
           const i = leads.indexOf(x);
           return [
             escapeHTML(x.customer),
             escapeHTML(x.contact),
             escapeHTML(x.mode),
             escapeHTML(x.origin + " → " + x.destination),
             escapeHTML(x.volume),
             `<span class="pill ${due(x) === "Overdue" ? "warn" : ""}">${due(x)}</span> ${escapeHTML(x.date)}`,
             `<select aria-label="Stage" onchange="save(leads.map((x,i)=>i===${i}?{...x,stage:this.value}:x))">${options(stages, x.stage)}</select>`,
             `<button onclick="edit(${i})">Edit</button>`,
           ];
         }),
       )
     : "<p>No enquiries here. Add an enquiry or choose another follow-up group.</p>"
 }</section>`;
}
function edit(i = -1) {
  if (blocked) return;
  const x = leads[i] || { stage: "New", date: today() };
  const dialog = $("dialog");
  dialog.classList.remove("assistant");
  dialog.innerHTML = `<div class="row"><h2>${i < 0 ? "New" : "Edit"} enquiry</h2><button onclick="this.closest('dialog').close()">Cancel</button></div><form>
 ${Object.entries({
   customer: "Customer",
   contact: "Contact",
   origin: "Origin",
   destination: "Destination",
   volume: "Expected volume (include unit)",
   date: "Follow-up date",
 })
   .map(
     ([k, l]) =>
       `<label>${l}<input required maxlength="120" type="${k === "date" ? "date" : "text"}" name="${k}" value="${escapeHTML(x[k] || "")}"></label>`,
   )
   .join("")}
 <label>Mode<select name="mode">${options(["Air", "Sea"], x.mode)}</select></label><label>Stage<select name="stage">${options(stages, x.stage)}</select></label><button class="primary">Save enquiry</button></form>`;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const item = Object.fromEntries(new FormData(e.target));
    for (const k in item)
      if (!(item[k] = item[k].trim()))
        return alert("Please complete all fields.");
    const next = leads.slice();
    next[i < 0 ? next.length : i] = item;
    scope = "All";
    if (save(next)) dialog.close();
  };
  dialog.showModal();
}
go(0);
