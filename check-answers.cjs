// Run with Node.js. No DOM library or external services needed.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const context = vm.createContext({});
for (const file of ["data.js", "insights.js", "app.js"]) {
  vm.runInContext(
    fs.readFileSync(file, "utf8").replace(/go\(0\);\s*$/, ""),
    context,
  );
}
function check(question, expected) {
  assert.ok(context.answer(question).includes(expected), question);
}
check("Which branch has the highest margin?", "Chennai ranks first");
check("Unpaid invoices above ₹2 lakh in West", "114 jobs");
check("Why did revenue change in November?", "447 to 448");
check("Top 5 salespeople by GP", "Karan Mehta ranks first");
check("Jobs with negative GP", "20 jobs");
check("Unpaid invoices over 60 days", "175 jobs");
check("Forecast revenue", "couldn’t match");
check("Revenue in Goa", "couldn’t match");
check("Delivered jobs without an invoice", "18 jobs");
check("Revenue for cancelled jobs", "excluded");
check("Unpaid invoices under 30 days", "couldn’t match");
vm.runInContext("filters = {month:'Nov'}", context);
check("Revenue", "448 jobs");
check("Revenue in October", "No matching jobs");
console.log("13 checks passed");
