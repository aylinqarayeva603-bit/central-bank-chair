/* Кресло центробанка v2: модель без DOM. Описана на /model/. Одинаковый сценарий (сид + уровень) = одинаковые события и шум. */
(function (root) {
  "use strict";

  // Стартовые значения: ЦБ Азербайджана и Госкомстат, осень 2026 (источники на /model/)
  var START = { rate: 6.5, infl: 5.5, unemp: 5.2, fx: 1.70 };
  var P = {
    target: 4, band: 2,      // цель ЦБА 4 ± 2 %
    rStar: 1.5,              // нейтральная реальная ставка (допущение)
    uStar: 5.2,              // «естественная» безработица = стартовая
    okun: 0.35,              // закон Оукена
    phillips: 0.05,          // перегрев разгоняет цены
    sens: 0.11,              // ставка охлаждает экономику
    loanSpread: 8.5,         // надбавка банков к ставке ЦБ (допущение)
    months: 24
  };

  // Уровни сложности
  var DIFF = {
    easy:   { lag: 4, noise: 0.6, crisis: 0.85, freq: 0.35, res0: 110 },
    normal: { lag: 6, noise: 1.0, crisis: 1.3, freq: 0.45, res0: 100, sens: 0.25, phillips: 0.12 },
    hard:   { lag: 8, noise: 1.4, crisis: 1.3, freq: 0.60, res0: 85 }
  };

  // Случайные события (тексты в game.js по id)
  var EVENTS = {
    oilDown: { kind: "hot", res: -22, y: -0.8, oil: 0.75 },
    food:    { kind: "hot", pi: 0.9 },
    fed:     { kind: "hot", res: -12 },
    budget:  { kind: "hot", y: 1.0 },
    oilUp:   { kind: "good", res: 18, y: 0.5, oil: 1.2 },
    harvest: { kind: "good", pi: -0.5 },
    calm:    { kind: "" },
    credit:  { kind: "hot", y: 0.6, credit: 4 }
  };
  var DECK = ["oilDown", "food", "fed", "budget", "oilUp", "harvest", "calm", "credit"];

  function rng(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, R) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function scaled(id, c) {
    var b = EVENTS[id], e = { id: id, kind: b.kind };
    var k = b.kind === "hot" ? c : 1;
    ["res", "y", "pi", "credit"].forEach(function (f) { if (b[f] != null) e[f] = b[f] * k; });
    if (b.oil) e.oil = b.oil;
    return e;
  }

  // Сценарий: все события, шум и цена нефти на 24 месяца вперёд
  function scenario(seed, diff) {
    var D = DIFF[diff] || DIFF.normal, R = rng(seed), c = D.crisis;
    var oilAt = 6 + Math.floor(R() * 4), foodAt = 14 + Math.floor(R() * 4);
    var deck = shuffle(DECK.slice(), R).concat(shuffle(DECK.slice(), R), shuffle(DECK.slice(), R));
    var ev = [null], nz = [null];
    for (var m = 1; m <= P.months; m++) {
      var o = m - oilAt, f = m - foodAt, e;
      if (m === 1) e = { id: "first", kind: "" };
      else if (o >= 0 && o < 4) e = { id: "crash", phase: o, of: 4, kind: "hot", res: -17 * c, y: -0.4 * c, oil: o === 0 ? 0.65 : null };
      else if (f >= 0 && f < 3) e = { id: "foodwave", phase: f, of: 3, kind: "hot", pi: 0.55 * c };
      else if (R() < D.freq) e = scaled(deck.shift(), c);
      else e = scaled("calm", c);
      ev.push(e);
      nz.push({ g: R() * 2 - 1, r: R() * 2 - 1, i: R() * 2 - 1, o: R() * 2 - 1 });
    }
    // цена нефти, индекс: 100 = старт игры
    var oil = [100];
    for (m = 1; m <= P.months; m++) {
      var x = oil[m - 1], e2 = ev[m];
      if (e2.oil) x *= e2.oil;
      else if (e2.id === "crash") x *= 1 + nz[m].o * 0.02;
      else x += 0.12 * (100 - x);
      x *= 1 + nz[m].o * 0.025;
      oil.push(Math.round(x * 10) / 10);
    }
    return { seed: seed, diff: diff in DIFF ? diff : "normal", oilAt: oilAt, foodAt: foodAt, ev: ev, nz: nz, oil: oil };
  }

  function init(sc) {
    var D = DIFF[sc.diff];
    return {
      m: 0, rate: START.rate, prevRate: START.rate, eff: START.rate,
      infl: START.infl, exp: 5.0, gap: 0.3, unemp: START.unemp,
      fx: START.fx, res: D.res0, cred: 0.6, price: 100, creditG: 12, oil: 100,
      fxPass: [], pending: 0, deval: 0, score: 0, inBand: 0,
      tot: { band: 0, out: 0, uok: 0, uhigh: 0, deval: 0 }
    };
  }

  // Один месяц. ev и n можно подменить (прогноз: известные события, без шума)
  function step(S, r, sc, ev, n) {
    var D = DIFF[sc.diff], m = S.m + 1;
    var e = ev || sc.ev[m] || {};
    n = n || sc.nz[m];
    S.prevRate = S.rate; S.rate = r;

    // 1. ставка доходит до экономики с задержкой
    S.eff += (S.rate - S.eff) / D.lag;
    var realGap = S.eff - (P.rStar + S.exp);

    // 2. разрыв выпуска; половина шока сейчас, половина в следующем месяце
    S.gap = 0.9 * S.gap - (D.sens || P.sens) * realGap + (e.y || 0) * 0.5 + S.pending + n.g * 0.12 * D.noise;
    S.pending = (e.y || 0) * 0.5;

    // 3. ожидания
    S.exp = 0.9 * S.exp + 0.1 * (S.cred * P.target + (1 - S.cred) * S.infl);

    // 4. резервы и курс
    var outflow = 1.4 * (S.rate - S.infl - 1);
    S.res = clamp(S.res + outflow + (e.res || 0) + n.r * 1.5 * D.noise, -10, 160);
    var fxShock = 0;
    if (S.res <= 0) {
      fxShock = 0.30; S.fx = +(S.fx * 1.30).toFixed(2); S.res = 45; S.deval++;
      S.cred = Math.max(0.15, S.cred - 0.3);
      for (var k = 0; k < 8; k++) S.fxPass.push(fxShock * 100 * 0.25 / 8);
    }
    var pass = S.fxPass.length ? S.fxPass.shift() : 0;

    // 5. инфляция за 12 месяцев
    S.infl = clamp(S.infl + 0.10 * (S.exp - S.infl) + (D.phillips || P.phillips) * S.gap + (e.pi || 0) + pass + n.i * 0.08 * D.noise, -3, 40);

    // 6. доверие
    var inBand = Math.abs(S.infl - P.target) <= P.band;
    S.cred = clamp(S.cred + (inBand ? 0.02 : -0.04), 0.1, 0.95);

    // 7. безработица, корзина, кредиты, нефть
    S.unemp = clamp(P.uStar - P.okun * S.gap, 2, 15);
    S.price = S.price * (1 + S.infl / 1200);
    S.creditG = clamp(12 - 1.6 * realGap + 1.2 * S.gap + (e.credit || 0), -8, 40);
    if (sc.oil[m] != null) S.oil = sc.oil[m];

    // очки месяца, по строкам
    var items = [];
    if (inBand) { items.push({ k: "band", v: 3 }); S.inBand++; }
    else items.push({ k: "out", v: -Math.min(4, Math.abs(S.infl - P.target) - P.band), x: S.infl > P.target ? "hi" : "lo" });
    if (S.unemp <= 6) items.push({ k: "uok", v: 1 });
    else items.push({ k: "uhigh", v: -(S.unemp - 6) });
    if (fxShock) items.push({ k: "deval", v: -15 });
    var pts = 0;
    items.forEach(function (it) { pts += it.v; S.tot[it.k] += it.v; });
    S.score += pts;
    S.m = m;
    return { pts: pts, items: items, fxShock: fxShock, inBand: inBand };
  }

  // Прогноз: ставка не меняется, новых событий нет, известны только новость этого месяца и идущий кризис
  function forecast(S, r, sc, k) {
    var C = JSON.parse(JSON.stringify(S)), out = [], zero = { g: 0, r: 0, i: 0, o: 0 }, now = S.m + 1;
    for (var j = 1; j <= k && C.m < P.months; j++) {
      var mm = C.m + 1, e = sc.ev[mm], known = null;
      if (mm === now) known = e;
      else if (e && e.phase > 0 && mm - e.phase <= now) known = e;
      var dv = C.deval;
      step(C, r, sc, known || { kind: "" }, zero);
      out.push({ m: C.m, infl: C.infl, unemp: C.unemp, res: C.res, fx: C.fx, deval: C.deval > dv });
    }
    return out;
  }

  function grade(S) {
    if (S.deval === 0 && S.inBand >= 20 && S.score >= 75) return "A";
    if (S.deval === 0 && S.inBand >= 20) return "B1";
    if (S.deval === 0 && S.inBand >= 14) return "B2";
    if (S.deval === 0) return "C";
    return "D";
  }

  var api = { START: START, P: P, DIFF: DIFF, scenario: scenario, init: init, step: step, forecast: forecast, grade: grade, rng: rng };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KCModel = api;
})(this);
