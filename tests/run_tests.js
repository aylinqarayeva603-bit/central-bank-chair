// Test runs for the Central Bank Chair model. Run: node tests/run_tests.js
// Every run uses the same scenario (seed 2027, normal level), so results are repeatable.
const M = require("../assets/model.js");
const SEED = 2027, LEVEL = "normal";
let failed = 0;
function check(name, ok, detail) { console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  (" + detail + ")" : "")); if (!ok) failed++; }

function play(policy, seed = SEED, level = LEVEL) {
  const sc = M.scenario(seed, level), S = M.init(sc), rows = [];
  for (let m = 1; m <= M.P.months; m++) {
    const r = Math.round(policy(S, m) * 4) / 4;
    M.step(S, r, sc);
    rows.push({ m, rate: r, infl: S.infl, unemp: S.unemp, res: S.res, fx: S.fx, event: sc.ev[m].id });
  }
  return { S, rows, grade: M.grade(S), sc };
}
const f = (x, d = 1) => x.toFixed(d);

// Strategies a player might use
const hold = () => 6.5;                                                    // never touch the rate
const rule = S => Math.max(1, Math.min(20, 1.5 + S.infl + 1.5 * (S.infl - 4)));  // react early: rule of thumb (Taylor style)
const late = (S, m) => (S.infl > 8 ? 14 : 6.5);                            // wait until inflation is high, then hit hard
const cheap = () => 2;                                                     // cheap loans all the time

const runs = { "Hold 6.5% all game": hold, "React early (rule of thumb)": rule, "React late (wait for 8%)": late, "Cheap money (2% all game)": cheap };
console.log("== Strategy comparison, seed " + SEED + ", level " + LEVEL + " ==");
console.log("strategy | score | grade | months in 2-6% band | devaluations | final inflation | final unemployment");
const res = {};
for (const [name, p] of Object.entries(runs)) {
  const r = play(p); res[name] = r;
  console.log([name, r.S.score.toFixed(0), r.grade, r.S.inBand, r.S.deval, f(r.S.infl) + "%", f(r.S.unemp) + "%"].join(" | "));
}

console.log("\n== Month by month: React early ==");
console.log("month | event | rate | inflation | unemployment | reserves | AZN per $");
for (const x of res["React early (rule of thumb)"].rows) console.log([x.m, x.event, f(x.rate, 2), f(x.infl), f(x.unemp), f(x.res, 0), f(x.fx, 2)].join(" | "));

console.log("\n== Checks ==");
// 1. Same scenario gives the same result (the Share button depends on this)
const a = play(rule), b = play(rule);
check("same seed and moves give the same score", a.S.score === b.S.score, a.S.score.toFixed(2));
// 2. A rate hike works with a delay
{ const sc = M.scenario(1, "normal"); const z = { g: 0, r: 0, i: 0, o: 0 }, calm = { kind: "" };
  const A = M.init(sc), B = M.init(sc); const ia = [], ib = [];
  for (let m = 1; m <= 12; m++) { M.step(A, 6.5, sc, calm, z); M.step(B, 10, sc, calm, z); ia.push(A.infl); ib.push(B.infl); }
  check("rate hike to 10% lowers inflation vs holding (after 12 months)", ib[11] < ia[11], f(ib[11]) + "% vs " + f(ia[11]) + "%");
  const gap1 = ia[0] - ib[0], gap12 = ia[11] - ib[11];
  check("the effect is small at first and grows over time (lag)", gap12 > 3 * gap1, "month 1 gap " + f(gap1, 2) + ", month 12 gap " + f(gap12, 2));
  check("hike raises unemployment (the trade-off)", B.unemp > A.unemp, f(B.unemp) + "% vs " + f(A.unemp) + "%"); }
// 3. Cheap money drains reserves and can break the manat
check("2% rate all game leads to a devaluation", res["Cheap money (2% all game)"].S.deval > 0, "devaluations: " + res["Cheap money (2% all game)"].S.deval);
// 4. Reacting early beats waiting
check("react early scores higher than react late", res["React early (rule of thumb)"].S.score > res["React late (wait for 8%)"].S.score);
// 5. Harder levels are harder: same rule on 20 scenarios
const avg = lvl => { let s = 0; for (let k = 1; k <= 20; k++) s += play(rule, k, lvl).S.score; return s / 20; };
const e = avg("easy"), n = avg("normal"), h = avg("hard");
check("average score: easy > normal > hard", e > n && n > h, f(e, 0) + " / " + f(n, 0) + " / " + f(h, 0));
console.log(failed ? "\n" + failed + " check(s) failed" : "\nAll checks passed");
process.exit(failed ? 1 : 0);
