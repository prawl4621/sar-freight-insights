function briefing(a) {
  const zones = group(a, "zone").sort((a, b) => b.r - a.r);
  const leader =
    zones.length > 1
      ? zones[0]
      : group(a, "branch").sort((a, b) => b.r - a.r)[0];
  const periods = months.map((m) => stats(a.filter((x) => x.month === m)));
  const [first, last] = [periods[0], periods[2]];
  const trend =
    first.r && last.r
      ? `November revenue was ${Math.abs((last.r / first.r - 1) * 100).toFixed(1)}% ${last.r >= first.r ? "above" : "below"} September.`
      : "";
  const notes = [
    ["Over 60 days", "Collections", "in jobs unpaid for over 60 days"],
    ["Missing invoice", "Billing", "delivered without an invoice"],
    ["Negative GP", "Losses", "in gross losses"],
  ];
  return `<section class="brief"><div class="row"><h2>Executive briefing</h2><small>Based on ${fmt(a.length)} selected jobs</small></div>
 <div class="notes">${notes
   .map(([t, title, detail], i) => {
     const x = stats(a.filter((j) => j.tags.includes(t)));
     return `<button onclick="tag='${t}';query='';go(3)"><span>${title} · ${x.n} ${x.n === 1 ? "job" : "jobs"} ↗</span><div>${x.n ? short(i === 2 ? -x.g : x.r) + " " + detail : "No flagged jobs"}</div></button>`;
   })
   .join(
     "",
   )}</div><p>${leader.name} ${leader.n === a.length ? "accounts for all" : "leads with " + dec((100 * leader.r) / stats(a).r, "%") + " of"} selected revenue. ${trend}</p></section>`;
}
const samples = [
  "Which branch has the highest margin?",
  "Unpaid invoices above ₹2 lakh in West",
  "Why did revenue change in November?",
  "Top 5 salespeople by GP",
  "Jobs with negative GP",
];
function ask() {
  const box = $("dialog");
  box.classList.add("assistant");
  box.onclose = () => {
    if (!box.open) {
      box.classList.remove("assistant");
      box.replaceChildren();
    }
    box.onclose = null;
  };
  box.innerHTML = `<div class="row"><h2>✦ Ask SAR</h2><button onclick="this.closest('dialog').close()">Close</button></div>
 <p>Rule-based shipment analysis · ${escapeHTML(Object.values(filters).filter(Boolean).join(" · ") || "All bookings")} · Dashboard filters apply</p>
 <form><input aria-label="Question" maxlength="180" required placeholder="Ask about revenue, margins or invoices"><button>Ask</button></form>
 <div class="actions">${samples.map((s, i) => `<button type="button" onclick="this.closest('dialog').querySelector('input').value=samples[${i}];this.closest('dialog').querySelector('form').requestSubmit()">${s}</button>`).join("")}</div>
 <div id="answer" aria-live="polite">Try a suggested question or include a month, zone, branch or salesperson. Each question starts fresh.</div>`;
  box.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    $("#answer").innerHTML = answer(box.querySelector("input").value);
  };
  box.showModal();
}
function answer(input) {
  let q = input
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/september|october|november/g, (m) => m.slice(0, 3));
  const unsupported =
    "I couldn’t match that request. Try one metric, a ranking or an invoice search using the examples above.";
  if (
    /forecast|predict|next year|customer|enquir|january|february|march|april|june|july|august|december|\b(jan|feb|mar|apr|may|jun|jul|aug|dec)\b|\b20(?!26)\d\d\b|excluding|except |\bnot\b/.test(
      q,
    )
  )
    return unsupported;
  if (
    /\b(cost|median|budget|target|average revenue|exchange rate|tax|profitability forecast)\b/.test(
      q,
    )
  )
    return unsupported;
  const labels = [];
  let a = jobs.filter((x) =>
    Object.entries(filters).every(([k, v]) => !v || x[k] === v),
  );
  const trend = /why|trend|change|drop|declin|increas|decreas/.test(q);
  let requested = [];
  for (const k of Object.keys(fields)) {
    const found = unique(jobs, k).filter((v) =>
      new RegExp("\\b" + v.toLowerCase() + "s?\\b").test(q),
    );
    if (k === "month") requested = months.filter((m) => found.includes(m));
    if (found.length && !(trend && k === "month")) {
      a = a.filter((x) => found.includes(x[k]));
      labels.push(found.join(" or "));
    }
  }
  // Do not let an unknown location silently expand to all jobs.
  const entities = Object.keys(fields)
    .flatMap((k) => unique(jobs, k))
    .map((v) => v.toLowerCase());
  for (const [, word] of q.matchAll(/\b(?:in|from|for|at)\s+([a-z]+)/g)) {
    if (
      !entities.some((v) => v === word || v.startsWith(word + " ")) &&
      !/^(the|a|an|all|each|every|this|last|over|more|less|above|under|air|sea|sales|paid|unpaid|negative|cancelled|delivered|jobs|shipments|invoices|exports|imports|transit|inr|rupees|top|revenue|gross|profit|margin|gp)$/.test(
        word,
      )
    )
      return unsupported;
  }
  if (/\b(last|next|yesterday|today|weekly|quarterly|yoy)\b/.test(q))
    return unsupported;
  if (
    trend &&
    /unpaid|negative|delivered|outstanding|overdue|paid|loss/.test(q)
  )
    return unsupported;
  if (trend) {
    if (!/revenue|sales\b/.test(q) || filters.month || requested.length > 2)
      return "For revenue changes, clear the month filter and ask about October or November revenue.";
    const end = requested.at(-1) || "Nov",
      start =
        requested.length === 2 ? requested[0] : months[months.indexOf(end) - 1];
    const period = (m) => a.filter((x) => x.month === m);
    const before = stats(period(start)),
      after = stats(period(end));
    if (!before.n || !after.n)
      return "Two months with matching jobs are needed for this comparison.";
    const diff = after.r - before.r;
    const changes = unique(a, "branch")
      .map((name) => [
        name,
        ...[start, end].map(
          (m) => stats(period(m).filter((x) => x.branch === name)).r,
        ),
      ])
      .sort((x, y) => Math.sign(diff || 1) * (y[2] - y[1] - (x[2] - x[1])));
    return `<p>${labels.join(" · ")} Revenue · ${start} to ${end}</p><b>${cash(diff)} (${dec((100 * diff) / before.r, "%")})</b>Bookings moved from ${before.n} to ${after.n}. Average revenue per job moved from ${cash(before.r / before.n)} to ${cash(after.r / after.n)}. Branch changes show contributions, not causes.${table(
      ["Branch", start, end, "Change"],
      changes.map(([n, x, y]) => [n, cash(x), cash(y), cash(y - x)]),
    )}`;
  }
  const restrict = (label, test) => {
    labels.push(label);
    a = a.filter(test);
  };
  if (/\bdelivered\b/.test(q))
    restrict("Delivered", (x) => x.status === "Delivered");
  if (/\bin transit\b/.test(q))
    restrict("In transit", (x) => x.status === "In transit");
  if (/\bcancelled\b/.test(q))
    return "Cancelled jobs are excluded from the active dataset. See Data quality for the cancellation audit.";
  const age = q.match(/(?:over|above|older than|more than|>)\s*(\d+)\s*days/);
  if (!age && /\d+\s*days/.test(q)) return unsupported;
  if (age || /overdue|aged/.test(q)) {
    const d = age ? Number(age[1]) : 60;
    restrict("Unpaid > " + d + " days", (x) => x.age !== null && x.age > d);
  } else if (/unpaid|outstanding|open invoices/.test(q))
    restrict("Unpaid invoices", (x) => x.age !== null);
  else if (/missing invoice|no invoice|without (an )?invoice|unbilled/.test(q))
    restrict("Delivered without invoice", (x) =>
      x.tags.includes("Missing invoice"),
    );
  else if (/\bpaid\b/.test(q)) restrict("Paid", (x) => x.days !== null);
  if (
    /\binvoices?\b/.test(q) &&
    !/missing|without|no invoice|unbilled|unpaid|paid|outstanding|overdue|aged/.test(
      q,
    )
  )
    restrict("Invoiced", (x) => Boolean(x.invoice));
  if (/loss|negative|unprofitable/.test(q))
    restrict("Negative GP", (x) => x.g < 0);
  const amount = q
    .replace(/\d+\s*days/g, "")
    .match(
      /(above|below|over|under|more than|less than|>|<)\s*(?:₹|rs\.?|inr)?\s*([\d.]+)\s*(lakh|lac|crore|cr|k|l)?/,
    );
  if (amount) {
    if (/%|margin|profit|\bgp\b/.test(q)) return unsupported;
    const value = Math.round(
      Number(amount[2]) *
        100 *
        ({ lakh: 1e5, lac: 1e5, l: 1e5, crore: 1e7, cr: 1e7, k: 1000 }[
          amount[3]
        ] || 1),
    );
    if (!Number.isFinite(value)) return unsupported;
    const high = /above|over|more|>/.test(amount[1]);
    restrict("Revenue " + (high ? "> " : "< ") + cash(value), (x) =>
      high ? x.r > value : x.r < value,
    );
  }
  const dim = /branch/.test(q)
    ? "branch"
    : /salespeople|salesperson|sales team|owners?|salesmen/.test(q)
      ? "owner"
      : /zones?|regions?/.test(q)
        ? "zone"
        : /month/.test(q)
          ? "month"
          : null;
  if (
    /highest revenue.*lowest|lowest.*highest revenue/.test(q) &&
    dim &&
    /margin/.test(q) &&
    /revenue/.test(q)
  ) {
    if (!a.length) return "No matching jobs.";
    const rows = group(a, dim).sort((x, y) => y.r - x.r);
    const bottom = rows.reduce((x, y) => (y.m < x.m ? y : x));
    return (
      `<h2>${rows[0].name} leads revenue at ${cash(rows[0].r)}. ${bottom.name} has the lowest margin at ${dec(bottom.m, "%")}.</h2>` +
      table(
        [fields[dim], "Revenue", "Margin"],
        rows.map((x) => [x.name, cash(x.r), dec(x.m, "%")]),
      )
    );
  }
  if (
    !labels.length &&
    !dim &&
    !/revenue|profit|margin|\bgp\b|jobs|shipments|payment|collection/.test(q)
  )
    return unsupported;
  if (!a.length)
    return "No matching jobs. Check your question and dashboard filters.";
  const s = stats(a);
  const metric = /margin|profitability|gp\s*%/.test(q)
    ? "m"
    : /profit|\bgp\b/.test(q)
      ? "g"
      : /payment|collection/.test(q)
        ? "d"
        : /jobs|shipments|invoices/.test(q) && !/revenue/.test(q)
          ? "n"
          : "r";
  const display = (x) => [
    x.name,
    x.n,
    cash(x.r),
    cash(x.g),
    dec(x.m, "%"),
    dec(x.d),
  ];
  const summary = `<p>${labels.join(" · ") || "Selected bookings"} · ${fmt(s.n)} jobs</p>`;
  if (dim) {
    const low = /lowest|bottom|least|worst/.test(q);
    const rows = group(a, dim)
      .filter((x) => x[metric] !== null)
      .sort((x, y) => (low ? 1 : -1) * (x[metric] - y[metric]))
      .slice(0, Number(q.match(/(?:top|bottom)\s*(\d+)/)?.[1]) || Infinity);
    if (!rows.length) return "No matching values.";
    return (
      summary +
      `<h2>${rows[0].name} ranks first by ${{ m: "margin", g: "gross profit", r: "revenue", n: "job count", d: "payment days" }[metric]} (${low ? "lowest" : "highest"} first)</h2>` +
      table(
        [fields[dim], "Jobs", "Revenue", "GP", "Margin", "Avg. days"],
        rows.map(display),
      )
    );
  }
  return (
    summary +
    table(
      ["Revenue", "GP", "Margin", "Avg. payment"],
      [[cash(s.r), cash(s.g), dec(s.m, "%"), dec(s.d, " days")]],
    ) +
    `<details><summary>Inspect ${s.n} matching jobs</summary>${table(
      ["Job", "Branch", "Owner", "Revenue", "GP", "Unpaid days"],
      a
        .sort((x, y) => y.r - x.r)
        .map((x) => [
          x.job,
          x.branch,
          x.owner,
          cash(x.r),
          cash(x.g),
          x.age ?? "—",
        ]),
    )}</details>`
  );
}
