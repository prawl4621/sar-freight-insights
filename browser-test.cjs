// Run with Playwright in an isolated test browser. No real contacts.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const url =
  process.argv[2] ||
  require("node:url").pathToFileURL(process.cwd() + "/index.html").href;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 950 },
      timezoneId: "Asia/Kolkata",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(url);
    const loc = (s) => p.locator(s),
      go = (i) => loc("nav button").nth(i).click(),
      sel = (i, v) => loc(".filters select").nth(i).selectOption(v);
    const count = async (s, n) => assert.equal(await loc(s).count(), n, s);
    const has = async (s, text) =>
      assert.ok((await loc(s).innerText()).includes(text), text);
    await has(".grid", "1,385");
    await has(".grid", "42.7");
    await has(".grid", "14.2%");
    await has(".grid", "₹36,13,54,159.41");
    await has(".grid", "₹5,13,16,999.45");
    await has(".brief", "175 jobs");
    await has(".brief", "18 jobs");
    await has(".brief", "20 jobs");
    await count(".chart rect", 6);
    const checks = await p.evaluate(() => {
      const keys = ["month", "zone", "branch", "owner", "mode", "direction"];
      const rows = JSON.parse(JSON.stringify(snapshot.jobs));
      let runs = 0;
      function verify(f) {
        filters = f;
        render();
        const matches = rows.filter((r) =>
          Object.keys(f).every((k) => r[k] === f[k]),
        );
        const cards = [...document.querySelectorAll(".grid article")];
        if (!matches.length) {
          if (
            cards.length ||
            !document.querySelector("main").innerText.includes("No matching")
          )
            throw Error("Empty filter");
          return;
        }
        const money = (i) =>
          Number(
            cards[i].querySelector("small").textContent.replace(/[₹,]/g, ""),
          );
        const values = cards.map((x) => x.querySelector("b").textContent);
        const total = (k) => matches.reduce((n, x) => n + x[k], 0);
        const paid = matches.filter((x) => x.days != null);
        const average = paid.length
          ? (total("days") / paid.length).toFixed(1) + " d"
          : "—";
        if (
          Math.round(money(0) * 100) !== total("r") ||
          Math.round(money(1) * 100) !== total("g") ||
          values[2] !== ((100 * total("g")) / total("r")).toFixed(1) + "%" ||
          Number(values[3].replaceAll(",", "")) !== matches.length ||
          values[4] !== average
        )
          throw Error(JSON.stringify(f));
        runs++;
      }
      for (const k of keys)
        for (const v of new Set(rows.map((x) => x[k]))) verify({ [k]: v });
      for (const x of rows.filter((_, i) => i % 40 === 0))
        verify(Object.fromEntries(keys.map((k) => [k, x[k]])));
      verify({ zone: "East", branch: "Mumbai" });
      verify({});
      return runs;
    });
    console.log(checks, "nonempty KPI scopes verified plus empty state");
    await sel(0, "Nov");
    await count(".chart rect", 2);
    await has(".brief", "448 selected");
    await sel(1, "West");
    await count('.filters option:text-is("Mumbai")', 1);
    await sel(2, "Mumbai");
    await sel(3, "Rahul Sharma");
    await sel(4, "Sea");
    await sel(5, "Import");
    await loc(".filters button").click();
    await go(1);
    for (const page of [1, 2]) {
      await go(page);
      await count("main tbody tr", page === 1 ? 16 : 24);
      for (const key of ["r", "g"]) {
        await loc("main section:not(.filters) select").selectOption(key);
        const sorted = await p.evaluate(
          (key) =>
            [...document.querySelectorAll("main tbody")].every((body) => {
              const nums = [...body.rows].map((row) =>
                Number(
                  row.cells[key === "r" ? 2 : 3].innerText.replace(/[₹,]/g, ""),
                ),
              );
              return nums.every((v, i) => !i || v <= nums[i - 1]);
            }),
          key,
        );
        assert.ok(sorted);
      }
    }
    await go(1);
    await loc("tbody button").first().click();
    await count("main tbody tr", 4);
    await loc(".filters button").click();
    for (const [i, n] of [175, 18, 20].entries()) {
      await go(0);
      await loc(".notes button").nth(i).click();
      await count("#queue tbody tr", n);
    }
    const job = await loc("#queue td").first().innerText();
    await loc("main input").fill(job);
    await count("#queue tbody tr", 1);
    const dl = p.waitForEvent("download");
    await loc("#download").click();
    const file = await dl;
    const csv = fs.readFileSync(await file.path(), "utf8");
    assert.ok(csv.includes(job) && csv.split("\n").length === 2);
    await loc("main input").fill("unknown");
    assert.ok(await loc("#download").isDisabled());
    await loc(".filters button").click();
    await count("#queue tbody tr", 217);
    await go(4);
    await count("main details", 14);
    await has("main", "37,14,88,559.31");
    for (const d of await loc("main details").all()) {
      await d.locator("summary").click();
      assert.ok(
        (await d.innerText()).includes("· row ") &&
          !(await d.innerText()).includes("undefined"),
      );
    }
    console.log("rankings, drill-down, exceptions, CSV and quality passed");
    await loc(".ask").click();
    for (const [i, t] of [
      "Chennai",
      "114 jobs",
      "447 to 448",
      "Karan Mehta",
      "20 jobs",
    ].entries()) {
      await loc("dialog .actions button").nth(i).click();
      await has("#answer", t);
    }
    await loc("dialog input").fill("Revenue in Goa");
    await loc("dialog input").press("Enter");
    await has("#answer", "couldn’t match");
    await p.keyboard.press("Escape");
    await go(5);
    const dates = await p.evaluate(() =>
      [-1, 0, 1].map((i) => {
        let d = new Date();
        d.setDate(d.getDate() + i);
        return d.toLocaleDateString("sv-SE");
      }),
    );
    for (const [i, date] of dates.entries()) {
      await loc("header button").click();
      await loc("form button").click();
      assert.ok(await loc("dialog").isVisible());
      for (const [k, v] of Object.entries({
        customer: "Test <client> " + i,
        contact: "test@example.org",
        origin: "DEL",
        destination: "SIN",
        volume: "10 kg",
        date,
      }))
        await loc("[name=" + k + "]").fill(v);
      await loc("[name=mode]").selectOption("Sea");
      await loc("form button").click();
    }
    await p.reload();
    await go(5);
    await count("main tbody tr", 3);
    for (const [i, t] of ["Overdue", "Today", "Upcoming"].entries()) {
      await loc("main .actions button")
        .nth(i + 1)
        .click();
      await count("main tbody tr", 1);
      await has("tbody", t);
      await has("tbody", "Test <client> " + i);
    }
    await loc("td button").click();
    await loc("[name=volume]").fill("20 kg");
    await loc("form button").click();
    await has("tbody", "20 kg");
    for (const stage of ["Quoted", "Won", "Lost", "New", "Quoted", "Won"]) {
      await loc("td select").first().selectOption(stage);
      assert.equal(await loc("td select").first().inputValue(), stage);
    }
    await p.reload();
    await go(5);
    await loc("main .actions button").last().click();
    await count("main tbody tr", 1);
    assert.equal(await loc("td select").inputValue(), "Won");
    await p.evaluate(() => localStorage.setItem("sar.enquiries.v1", "[null]"));
    await p.reload();
    await go(5);
    await has("main", "unavailable");
    await p.evaluate(() => localStorage.removeItem("sar.enquiries.v1"));
    await p.reload();
    console.log(
      "Ask SAR, CRM fields, validation, edit, all stages, due groups, storage and reload passed",
    );
    for (const width of [375, 768, 1024, 1280]) {
      await p.setViewportSize({ width, height: 800 });
      for (let i = 0; i < 6; i++) {
        await go(i);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          width + " page " + i,
        );
      }
      await loc(".ask").click();
      await loc("dialog .actions button").first().click();
      await has("#answer", "Chennai");
      await p.keyboard.press("Escape");
    }
    await p.goto(url + "#ask-sar");
    await p.reload();
    await has("dialog", "Ask SAR");
    assert.deepEqual(errors, []);
    console.log("24 responsive page checks, direct link and JS errors passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
