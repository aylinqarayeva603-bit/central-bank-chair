/* Кресло центробанка v2: интерфейс. Модель в model.js, описание на /model/. */
(function () {
  "use strict";
  var M = window.KCModel, P = M.P;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function lang() { return document.documentElement.lang === "en" ? "en" : "ru"; }
  function fmt(x, d) { var s = (+x).toFixed(d == null ? 1 : d); if (s === "-0.0" || s === "-0.00") s = s.slice(1); return lang() === "ru" ? s.replace(".", ",") : s; }
  function sgn(x, d) { return (x > 0 ? "+" : x < 0 ? "−" : "") + fmt(Math.abs(x), d); }
  function pf(v) { v = Math.round(v * 10) / 10; return sgn(v, v % 1 ? 1 : 0); }
  function pct(x, d) { return fmt(x, d) + (lang() === "ru" ? " %" : "%"); }

  // ---------- тексты ----------
  var T = {
    ru: {
      title: "Кресло центробанка: симуляция денежно-кредитной политики",
      months: ["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"],
      monthLine: function (n, lbl) { return "Месяц <b>" + n + " из 24</b> · " + lbl; },
      result: "итог", go: "Объявить решение", again: "Сыграть ещё", same: "как было",
      dialLo: "кредиты дешевле", dialHi: "кредиты дороже",
      diffName: { easy: "лёгкий", normal: "обычный", hard: "сложный" },
      diffAsk: "Сменить уровень и начать заново? Текущая игра пропадёт.",
      restartAsk: "Начать заново? Текущая игра пропадёт.",
      replayBar: function (n, who) { return who === "friend" ? "<b>Тот же сценарий, что у друга.</b> Те же события в те же месяцы. Серый пунктир на графике это его инфляция." : "<b>Попытка " + n + ": те же события, другая стратегия.</b> Серый пунктир на графике это попытка " + (n - 1) + "."; },
      tile: {
        inflOk: "в цели 2–6 %", inflHi: "выше цели", inflLo: "ниже цели",
        uOk: "норма до 6 %", uHi: "люди теряют работу",
        res: function (r) { return "резервы " + r + " из 100"; }, resLow: function (r) { return "резервы " + r + ", опасно"; },
        price: "было 100 манат", oil: "100 = цена в начале игры"
      },
      delta: function (arrow, v, unit) { return arrow + " " + v + unit + " за месяц"; },
      start: "старт", pp: " п.п.", same0: "= без изменений",
      fcTitle: function (r) { return "Прогноз, если ставка останется " + r; },
      fcHead: ["", "инфляция", "безработица", "резервы"],
      fcNote: "Примерный расчёт модели: без новых событий и случайностей. Реальность будет отличаться.",
      fcDeval: "Резервы кончатся: по этому прогнозу будет девальвация",
      fcMonth: function (m) { return "+" + m + " мес."; },
      ptsTitle: "Очки за прошлый месяц", ptsEmpty: "После первого решения тут будет видно, за что дали и за что сняли очки.",
      ptsAll: "Как считаются очки",
      item: {
        band: "инфляция в цели 2–6 %",
        out: function (x) { return x === "hi" ? "инфляция выше цели" : "инфляция ниже цели"; },
        uok: "безработица не выше 6 %", uhigh: "безработица выше 6 %", deval: "девальвация"
      },
      logEmpty: "Здесь будет история ваших решений.",
      logWhat: function (d) { return d === 0 ? "без изменений" : (d > 0 ? "выше на " : "ниже на ") + fmt(Math.abs(d), 2) + " п.п."; },
      logInfl: "инфляция", logDev: "девальвация",
      pts: function (p) { return pf(p) + " " + (p % 1 ? "очка" : plural(p, "очко", "очка", "очков")); },
      chartBand: "цель ЦБ 4 ± 2 %", chartM: " мес", chartEmpty: "линия пойдёт вправо после первого решения", chartZero: "ноль: курс не удержать",
      chartFc: "прогноз", oilStart: "цена в начале",
      lg: {
        infl: "инфляция за 12 мес.", rate: "ставка ЦБ", unemp: "безработица", res: "валютные резервы, 100 = старт",
        oil: "нефть, индекс: 100 = цена в начале игры", fc: "прогноз модели", ghost: function (who, n) { return who === "friend" ? "попытка друга" : "попытка " + n; }
      },
      grade: {
        A: ["Инфляция под контролем", "Цены росли в пределах цели почти всё время, а курс устоял. Так и выглядит спокойная работа центробанка: мало сюрпризов."],
        B1: ["Цены удержаны, но дорогой ценой", "Инфляция была в цели, но ставка была такой высокой, что люди теряли работу. Посмотрите на график безработицы: можно ли было держать ставку пониже?"],
        B2: ["Неплохо, но были промахи", "Большую часть времени инфляция была в цели. Посмотрите на график: где решение пришло поздно? Ставка действует через полгода, поэтому решать надо заранее."],
        C: ["Курс устоял, цены нет", "Инфляция часто выходила из цели. Попробуйте реагировать раньше: поднимите ставку, когда инфляция только начинает расти, а не когда уже 8 %."],
        D: ["Случилась девальвация", "Резервы кончились, и манат подешевел. Так было в 2015 году в реальности, когда нефть упала. Низкая ставка при высокой инфляции выгоняет деньги в доллары."]
      },
      kicker: function (d) { return "Итог двух лет в кресле · уровень " + d; },
      kickerShared: function (d) { return "Результат по ссылке · уровень " + d; },
      extra: function (S) { return "Инфляция в конце " + pct(S.infl) + ", безработица " + pct(S.unemp) + ", девальваций " + S.deval + "."; },
      breakTitle: "Откуда очки",
      brk: {
        band: function (n) { return "инфляция в цели, " + n + " " + plural(n, "месяц", "месяца", "месяцев") + " × 3"; },
        out: "инфляция вне цели", uok: function (n) { return "безработица в норме, " + n + " × 1"; },
        uhigh: "безработица выше 6 %", deval: function (n) { return "девальвация, " + n + " × 15"; }, total: "итого"
      },
      cmpTitle: "Сравнение попыток", cmpRows: ["Оценка", "Очки", "Месяцев в цели", "Девальваций", "Корзина в конце, ₼", "Безработица в среднем"],
      cmpCol: function (a) { return a.who === "friend" ? "Друг" : "Попытка " + a.n; },
      cmpBetter: function (d) { return d > 0 ? "Новая стратегия дала на " + fmt(d, 0) + " " + plural(Math.round(d), "очко", "очка", "очков") + " больше." : d < 0 ? "Прошлая стратегия была лучше на " + fmt(-d, 0) + " " + plural(Math.round(-d), "очко", "очка", "очков") + "." : "Очков столько же."; },
      replay: "Те же события, другая стратегия", replayShared: "Сыграть этот же сценарий",
      shareText: function (g, b, s) { return "Кресло центробанка: моя оценка " + g + ". Инфляция в цели " + b + " из 24 месяцев, " + s + " " + plural(Math.abs(s), "очко", "очка", "очков") + ". Откройте ссылку, там мой результат и этот же сценарий:"; },
      copied: "Ссылка с результатом скопирована, можно вставить в чат.",
      first: ["Первое заседание", "Инфляция 5,5 %, это внутри цели 4 ± 2 %. Ставка 6,5 %. Оставите как есть или измените?"],
      deval: function (fx) { return ["Девальвация маната", "Резервы кончились, курс 1,70 удержать не вышло. Доллар теперь " + fmt(fx, 2) + " маната. Импорт дорожает, цены пойдут вверх."]; },
      ev: {
        crash: function (p) { return p === 0 ? ["Нефть рухнула на 35 %", "Как в 2015 году. Долларов от экспорта станет меньше на несколько месяцев. Резервы будут таять каждый месяц. Если они кончатся, курс 1,70 не удержать."] : ["Нефть всё ещё дешёвая, месяц " + (p + 1) + " из 4", "Резервы продолжают таять. Высокая ставка делает манат выгоднее доллара и сдерживает отток."]; },
        foodwave: function (p) { return p === 0 ? ["Цены на продукты пошли вверх", "Неурожай у соседей: мука, масло и сахар дорожают три месяца подряд. Если люди решат, что так будет всегда, они начнут поднимать цены сами."] : ["Продукты дорожают, месяц " + (p + 1) + " из 3", "Инфляция ползёт вверх. Ставка не сделает хлеб дешевле, но может не дать ожиданиям разогнаться."]; },
        oilDown: ["Нефть подешевела на 25 %", "Доллары от экспорта нефти идут в страну медленнее. Резервы для курса тают, экономика слабеет."],
        food: ["Подорожали продукты на мировом рынке", "Пшеница и масло дороже. Цены в магазинах растут, ставка тут ни при чём, но ожидания людей портятся."],
        fed: ["ФРС США подняла ставку", "Доллар стал выгоднее маната. Часть денег уходит в доллары, резервы тают быстрее."],
        budget: ["Правительство увеличило расходы бюджета", "Стройки и зарплаты бюджетникам. Экономика разгоняется, цены за ней."],
        oilUp: ["Нефть подорожала на 20 %", "Больше долларов от экспорта. Резервы растут, экономика оживает."],
        harvest: ["Хороший урожай", "Овощи и фрукты дешевеют, инфляция на месяц ниже."],
        calm: ["Спокойный месяц", "Новостей нет. Экономика живёт решениями, принятыми раньше."],
        credit: ["Банки раздают кредиты активнее", "Люди берут кредиты на машины и ремонт. Спрос растёт."]
      },
      overTitle: "Игра окончена", overShow: "Показать итог"
    },
    en: {
      title: "Central Bank Chair: a monetary policy simulation",
      months: ["January","February","March","April","May","June","July","August","September","October","November","December"],
      monthLine: function (n, lbl) { return "Month <b>" + n + " of 24</b> · " + lbl; },
      result: "final", go: "Announce decision", again: "Play again", same: "unchanged",
      dialLo: "cheaper loans", dialHi: "dearer loans",
      diffName: { easy: "easy", normal: "normal", hard: "hard" },
      diffAsk: "Change the level and start over? The current game will be lost.",
      restartAsk: "Start over? The current game will be lost.",
      replayBar: function (n, who) { return who === "friend" ? "<b>Same scenario as your friend.</b> The same events in the same months. The grey dashed line on the chart is their inflation." : "<b>Attempt " + n + ": same events, different strategy.</b> The grey dashed line on the chart is attempt " + (n - 1) + "."; },
      tile: {
        inflOk: "on target 2–6%", inflHi: "above target", inflLo: "below target",
        uOk: "normal, up to 6%", uHi: "people are losing jobs",
        res: function (r) { return "reserves " + r + " of 100"; }, resLow: function (r) { return "reserves " + r + ", danger"; },
        price: "was 100 manat", oil: "100 = price at the start"
      },
      delta: function (arrow, v, unit) { return arrow + " " + v + unit + " vs last month"; },
      start: "start", pp: " pp", same0: "= no change",
      fcTitle: function (r) { return "Forecast if the rate stays at " + r; },
      fcHead: ["", "inflation", "unemployment", "reserves"],
      fcNote: "A rough model estimate: no new events and no randomness. Reality will differ.",
      fcDeval: "Reserves run out: this forecast ends in a devaluation",
      fcMonth: function (m) { return "+" + m + " mo."; },
      ptsTitle: "Points for last month", ptsEmpty: "After your first decision you will see here what you gained and lost points for.",
      ptsAll: "How the score works",
      item: {
        band: "inflation on target 2–6%",
        out: function (x) { return x === "hi" ? "inflation above target" : "inflation below target"; },
        uok: "unemployment at 6% or lower", uhigh: "unemployment above 6%", deval: "devaluation"
      },
      logEmpty: "Your decisions will show up here.",
      logWhat: function (d) { return d === 0 ? "unchanged" : (d > 0 ? "up " : "down ") + fmt(Math.abs(d), 2) + " pp"; },
      logInfl: "inflation", logDev: "devaluation",
      pts: function (p) { return pf(p) + " pt" + (Math.abs(p) === 1 ? "" : "s"); },
      chartBand: "target 4 ± 2%", chartM: " mo", chartEmpty: "the line will move right after your first decision", chartZero: "zero: the rate can't be held",
      chartFc: "forecast", oilStart: "starting price",
      lg: {
        infl: "inflation, 12 months", rate: "policy rate", unemp: "unemployment", res: "FX reserves, 100 = start",
        oil: "oil price index, 100 = price at the start", fc: "model forecast", ghost: function (who, n) { return who === "friend" ? "friend's attempt" : "attempt " + n; }
      },
      grade: {
        A: ["Inflation under control", "Prices grew within the target nearly all the time, and the exchange rate held. That is what calm central banking looks like: few surprises."],
        B1: ["Prices held, at a high cost", "Inflation stayed on target, but the rate was so high that people lost their jobs. Look at the unemployment chart: could the rate have been lower?"],
        B2: ["Not bad, with some misses", "Inflation was on target most of the time. Look at the chart: where did a decision come too late? The rate works with a six month delay, so act early."],
        C: ["The currency held, prices did not", "Inflation often left the target. Try reacting sooner: raise the rate when inflation starts to climb, not when it is already at 8%."],
        D: ["A devaluation happened", "Reserves ran out and the manat fell. That really happened in 2015 when oil prices crashed. A low rate with high inflation pushes money into dollars."]
      },
      kicker: function (d) { return "Two years in the chair · " + d + " level"; },
      kickerShared: function (d) { return "Shared result · " + d + " level"; },
      extra: function (S) { return "Final inflation " + pct(S.infl) + ", unemployment " + pct(S.unemp) + ", devaluations " + S.deval + "."; },
      breakTitle: "Where the points came from",
      brk: {
        band: function (n) { return "inflation on target, " + n + " month" + (n === 1 ? "" : "s") + " × 3"; },
        out: "inflation off target", uok: function (n) { return "unemployment normal, " + n + " × 1"; },
        uhigh: "unemployment above 6%", deval: function (n) { return "devaluation, " + n + " × 15"; }, total: "total"
      },
      cmpTitle: "Attempts compared", cmpRows: ["Grade", "Points", "Months on target", "Devaluations", "Basket at the end, ₼", "Average unemployment"],
      cmpCol: function (a) { return a.who === "friend" ? "Friend" : "Attempt " + a.n; },
      cmpBetter: function (d) { return d > 0 ? "The new strategy scored " + fmt(d, 0) + " points more." : d < 0 ? "The earlier strategy was better by " + fmt(-d, 0) + " points." : "Same number of points."; },
      replay: "Same events, new strategy", replayShared: "Play this same scenario",
      shareText: function (g, b, s) { return "Central Bank Chair: I got an " + g + ". Inflation on target " + b + " of 24 months, " + s + " points. Open the link to see my result and play the same scenario:"; },
      copied: "Link with your result copied, paste it into a chat.",
      first: ["First meeting", "Inflation is 5.5%, inside the 4 ± 2% target. The rate is 6.5%. Keep it or move it?"],
      deval: function (fx) { return ["The manat is devalued", "Reserves ran out and the 1.70 rate could not be held. A dollar now costs " + fmt(fx, 2) + " manat. Imports get dearer and prices will rise."]; },
      ev: {
        crash: function (p) { return p === 0 ? ["Oil crashes by 35%", "Like in 2015. Fewer export dollars will come in for several months. Reserves will shrink every month. If they run out, 1.70 can't be held."] : ["Oil is still cheap, month " + (p + 1) + " of 4", "Reserves keep shrinking. A high rate makes the manat more attractive than the dollar and slows the outflow."]; },
        foodwave: function (p) { return p === 0 ? ["Food prices start rising", "A bad harvest next door: flour, oil and sugar get dearer for three months in a row. If people decide it will last, they will start raising prices themselves."] : ["Food keeps getting dearer, month " + (p + 1) + " of 3", "Inflation is creeping up. The rate won't make bread cheaper, but it can stop expectations from running away."]; },
        oilDown: ["Oil falls by 25%", "Export dollars come in more slowly. Reserves for the exchange rate shrink, the economy weakens."],
        food: ["World food prices rise", "Wheat and cooking oil cost more. Shop prices rise, the rate can't help that, but people's expectations get worse."],
        fed: ["The US Fed raises its rate", "The dollar becomes more attractive than the manat. Some money moves into dollars, reserves shrink faster."],
        budget: ["The government spends more", "Construction and public sector pay. The economy speeds up, and prices follow."],
        oilUp: ["Oil rises by 20%", "More export dollars. Reserves grow, the economy picks up."],
        harvest: ["A good harvest", "Fruit and vegetables get cheaper, inflation dips for a month."],
        calm: ["A quiet month", "No news. The economy runs on decisions made earlier."],
        credit: ["Banks lend more eagerly", "People take loans for cars and repairs. Demand grows."]
      },
      overTitle: "Game over", overShow: "Show result"
    }
  };
  function t() { return T[lang()]; }
  function plural(n, a, b, c) { n = Math.abs(Math.round(n)); var m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return a; if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return b; return c; }
  function label(m) { return t().months[m % 12] + " " + (2027 + Math.floor(m / 12)); }
  function evText(e) { var x = t().ev[e.id]; if (typeof x === "function") return x(e.phase); return x || t().first; }

  // ---------- состояние ----------
  var cfg, sc, S, H, alert, chartMode = "infl", ghost = null, attempts = {}, shared = null, lastFc = [];
  function key() { return cfg.seed + ":" + cfg.diff; }
  function storedDiff() { try { var d = localStorage.getItem("kc-diff"); return d in M.DIFF ? d : "normal"; } catch (e) { return "normal"; } }

  function newGame(o) {
    o = o || {};
    cfg = { seed: o.seed != null ? o.seed >>> 0 : Math.floor(Math.random() * 2147483647), diff: o.diff || (cfg ? cfg.diff : storedDiff()) };
    try { localStorage.setItem("kc-diff", cfg.diff); } catch (e) {}
    sc = M.scenario(cfg.seed, cfg.diff);
    S = M.init(sc);
    H = [snap(null)];
    alert = null;
    var list = attempts[key()] || [];
    ghost = list.length ? list[list.length - 1] : null;
    S.over = false; S.grade = null;
    $("#rate").value = S.rate;
    $$("[data-diff]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.diff === cfg.diff ? "true" : "false"); });
    closeResult(false);
    setControls(true);
    renderAll(true);
  }
  function snap(res) {
    return { m: S.m, rate: S.rate, infl: S.infl, unemp: S.unemp, fx: S.fx, res: S.res, price: S.price, oil: S.oil, res_: res };
  }

  function step() {
    var r = parseFloat($("#rate").value);
    var res = M.step(S, r, sc);
    H.push(snap(res));
    alert = res.fxShock ? { fx: S.fx } : null;
    if (S.m >= P.months) { finish(); return; }
    renderAll();
  }

  // ---------- отрисовка ----------
  var lastNarrow = window.innerWidth < 640;
  window.addEventListener("resize", function () { var n = window.innerWidth < 640; if (n !== lastNarrow) { lastNarrow = n; drawChart(); } });

  function renderAll(first) {
    var L = t();
    document.title = L.title;
    $("#dial-lo").textContent = L.dialLo; $("#dial-hi").textContent = L.dialHi;
    $("#month-line").innerHTML = S.over ? L.monthLine(24, L.result) : L.monthLine(S.m + 1, label(S.m));
    $("#bar").style.width = (S.m / P.months * 100) + "%";
    $("#score").textContent = fmt(S.score, 0);
    setControls(!S.over);
    renderReplayBar();
    renderNews();
    updateRate();
    renderTiles(first);
    renderPts();
    renderLog();
    $("#loan").textContent = pct(S.rate + P.loanSpread);
    $("#credit").textContent = sgn(S.creditG) + (lang() === "ru" ? " %" : "%");
    drawChart();
  }

  function renderReplayBar() {
    var b = $("#replay-bar");
    if (!ghost || S.over) { b.hidden = true; return; }
    var n = (attempts[key()] || []).filter(function (a) { return a.who !== "friend"; }).length + 1;
    b.innerHTML = t().replayBar(n, ghost.who);
    b.hidden = false;
  }

  function renderNews() {
    var n = $("#news"), L = t();
    if (S.over) {
      var g = S.grade;
      n.className = "news over";
      n.innerHTML = '<div class="over-row"><span class="over-grade g-' + g.charAt(0) + '">' + g.charAt(0) + '</span><div><strong>' + L.overTitle + '</strong>' + L.grade[g][0] + '</div></div>' +
        '<div class="over-actions"><button class="btn-ghost" type="button" data-act="show">' + L.overShow + '</button><button class="btn-ghost" type="button" data-act="again">' + L.again + '</button></div>';
      return;
    }
    var e = sc.ev[S.m + 1], tx = evText(e), html = "";
    if (alert) { var a = L.deval(alert.fx); html += '<div class="alert"><strong>' + a[0] + '</strong>' + a[1] + '</div>'; }
    html += "<strong>" + tx[0] + "</strong>" + tx[1];
    n.className = "news " + (alert ? "hot" : (e.kind || ""));
    n.innerHTML = html;
  }

  function updateRate() {
    var r = parseFloat($("#rate").value), L = t();
    $("#rate-val").textContent = fmt(r, 2);
    var d = r - S.rate, el = $("#rate-delta");
    el.textContent = d === 0 ? L.same : sgn(d, 2);
    el.className = "rate-delta" + (d > 0 ? " up" : d < 0 ? " down" : "");
    $("#rate").setAttribute("aria-valuetext", pct(r, 2));
    var nd = $("#needle"); if (nd) nd.style.transform = "rotate(" + (r / 20 * 180) + "deg)";
    var dv = $("#dial-val"); if (dv) dv.textContent = pct(r, 2);
    renderForecast(r);
  }

  function renderForecast(r) {
    var box = $("#fc"), L = t();
    if (S.over) { box.hidden = true; lastFc = []; drawChart(); return; }
    box.hidden = false;
    lastFc = M.forecast(S, r, sc, 3);
    var dev = lastFc.some(function (f) { return f.deval; });
    var rows = lastFc.map(function (f, i) {
      var inB = Math.abs(f.infl - P.target) <= P.band;
      return "<tr><th>" + L.fcMonth(i + 1) + '</th><td class="num ' + (inB ? "ok" : "hot") + '">' + pct(f.infl) + '</td><td class="num ' + (f.unemp <= 6 ? "" : "hot") + '">' + pct(f.unemp) + '</td><td class="num ' + (f.res < 30 ? "hot" : "") + '">' + (f.deval ? "0" : Math.round(f.res)) + "</td></tr>";
    }).join("");
    box.innerHTML = '<div class="fc-title">' + L.fcTitle(pct(r, 2)) + '</div>' +
      '<table><thead><tr>' + L.fcHead.map(function (h) { return "<th>" + h + "</th>"; }).join("") + '</tr></thead><tbody>' + rows + '</tbody></table>' +
      (dev ? '<p class="fc-warn">' + L.fcDeval + '</p>' : "") +
      '<p class="fc-note">' + L.fcNote + '</p>';
    drawChart();
  }

  function renderTiles(first) {
    var L = t(), T2 = L.tile, cur = H[H.length - 1], prev = H.length > 1 ? H[H.length - 2] : null;
    var inB = Math.abs(S.infl - P.target) <= P.band;
    setTile("#t-infl", pct(S.infl), inB ? ["ok", T2.inflOk] : (S.infl > 6 ? ["hot", T2.inflHi] : ["cool", T2.inflLo]), delta(prev, cur, "infl", 1, L.pp), first);
    setTile("#t-unemp", pct(S.unemp), S.unemp <= 6 ? ["ok", T2.uOk] : ["hot", T2.uHi], delta(prev, cur, "unemp", 1, L.pp), first);
    setTile("#t-fx", fmt(S.fx, 2), S.res > 30 ? ["", T2.res(Math.round(S.res))] : ["hot", T2.resLow(Math.max(0, Math.round(S.res)))], delta(prev, cur, "fx", 2, " ₼"), first);
    setTile("#t-price", fmt(S.price, 1), [S.price - 100 > 15 ? "hot" : "", T2.price], delta(prev, cur, "price", 1, " ₼"), first);
    setTile("#t-oil", fmt(S.oil, 0), [S.oil < 80 ? "hot" : S.oil > 110 ? "ok" : "", T2.oil], deltaPct(prev, cur), first);
  }
  function delta(prev, cur, k, d, unit) {
    var L = t();
    if (!prev) return ["", L.start];
    var x = cur[k] - prev[k];
    if (Math.abs(x) < Math.pow(10, -d) / 2) return ["", L.same0];
    return [x > 0 ? "up" : "down", L.delta(x > 0 ? "▲" : "▼", fmt(Math.abs(x), d), unit)];
  }
  function deltaPct(prev, cur) {
    var L = t();
    if (!prev) return ["", L.start];
    var x = (cur.oil / prev.oil - 1) * 100;
    if (Math.abs(x) < 0.5) return ["", L.same0];
    return [x > 0 ? "up" : "down", L.delta(x > 0 ? "▲" : "▼", fmt(Math.abs(x), 0), lang() === "ru" ? " %" : "%")];
  }
  function setTile(id, v, s, d, first) {
    var tEl = $(id), vEl = tEl.querySelector(".v");
    var changed = vEl.textContent !== v && !first;
    vEl.textContent = v;
    var dEl = tEl.querySelector(".d"); dEl.className = "d " + d[0]; dEl.textContent = d[1];
    var sEl = tEl.querySelector(".s"); sEl.className = "s " + s[0]; sEl.textContent = s[1];
    tEl.className = "tile " + s[0];
    if (changed) { void tEl.offsetWidth; tEl.classList.add("flash"); }
  }

  function itemText(it) { var I = t().item; return typeof I[it.k] === "function" ? I[it.k](it.x) : I[it.k]; }
  function renderPts() {
    var box = $("#pts"), L = t(), last = H[H.length - 1].res_;
    var head = '<div class="pts-head"><span>' + L.ptsTitle + '</span>' + (last ? '<b class="num ' + (last.pts >= 0 ? "pos" : "neg") + '">' + pf(last.pts) + '</b>' : "") + '</div>';
    var body = last ? "<ul>" + last.items.map(function (it) { return '<li><b class="num ' + (it.v >= 0 ? "pos" : "neg") + '">' + pf(it.v) + "</b><span>" + itemText(it) + "</span></li>"; }).join("") + "</ul>" : '<p>' + L.ptsEmpty + '</p>';
    box.innerHTML = head + body + '<button class="link-sm" type="button" data-act="rules">' + L.ptsAll + '</button>';
  }

  function renderLog() {
    var ol = $("#log"), L = t();
    if (H.length === 1) { ol.innerHTML = '<li class="empty">' + L.logEmpty + "</li>"; return; }
    var out = "";
    for (var i = H.length - 1; i >= 1; i--) {
      var h = H[i], p = H[i - 1], r = h.res_;
      var mm = label(i - 1); mm = mm.charAt(0).toUpperCase() + mm.slice(1, 3) + " " + String(2027 + Math.floor((i - 1) / 12)).slice(2);
      var di = h.infl - p.infl;
      out += '<li' + (i === H.length - 1 ? ' class="new"' : "") + '><span>' + mm + '</span><span class="num">' + pct(h.rate, 2) + '</span><span>' + L.logWhat(h.rate - p.rate) + " · " + L.logInfl + ' <span class="num">' + pct(h.infl) + '</span> <span class="dl ' + (di > 0 ? "up" : "down") + '">' + (di >= 0 ? "▲" : "▼") + fmt(Math.abs(di)) + "</span>" + (r.fxShock ? " · " + L.logDev : "") +
        '<span class="why"><b class="num ' + (r.pts >= 0 ? "pos" : "neg") + '">' + L.pts(Math.round(r.pts * 10) / 10) + "</b> " + r.items.map(function (it) { return pf(it.v) + " " + itemText(it); }).join(", ") + "</span></span></li>";
    }
    ol.innerHTML = out;
  }

  // график на SVG без библиотек: факт, прогноз (пунктир того же цвета), прошлая попытка (серый пунктир)
  function drawChart() {
    if (!H) return;
    var narrow = window.innerWidth < 640, L = t();
    var svg = $("#chart"), W = narrow ? 330 : 720, Hh = narrow ? 220 : 260, Lp = 34, R = 12, Tp = 14, B = 28, FS = 13;
    svg.setAttribute("viewBox", "0 0 " + W + " " + Hh);
    var series, lo, hi, band = null;
    if (chartMode === "infl") { series = [{ k: "infl", c: "var(--red)", w: 2.6 }, { k: "rate", c: "var(--ink)", w: 1.8, step: true }]; lo = 0; hi = 10; band = [2, 6]; }
    else if (chartMode === "unemp") { series = [{ k: "unemp", c: "var(--saffron-ink)", w: 2.6 }]; lo = 3; hi = 9; }
    else if (chartMode === "res") { series = [{ k: "res", c: "var(--sky)", w: 2.6 }]; lo = 0; hi = 160; }
    else { series = [{ k: "oil", c: "var(--oil)", w: 2.6 }]; lo = 40; hi = 130; }
    var main = series[0].k;
    var fc = !S.over && main !== "oil" ? lastFc : [];
    var gs = ghost && ghost.s && ghost.s[main] ? ghost.s[main] : null;
    function ext(v) { lo = Math.min(lo, Math.floor(v - 0.5)); hi = Math.max(hi, Math.ceil(v + 0.5)); }
    H.forEach(function (h) { series.forEach(function (s) { ext(h[s.k]); }); });
    fc.forEach(function (f) { ext(f[main]); });
    if (gs) gs.forEach(ext);
    if (main === "res") { lo = Math.min(lo, 0); }
    var x = function (m) { return Lp + (W - Lp - R) * m / P.months; };
    var y = function (v) { return Tp + (Hh - Tp - B) * (1 - (v - lo) / (hi - lo)); };
    var out = "";
    if (band) out += '<rect x="' + Lp + '" y="' + y(band[1]) + '" width="' + (W - Lp - R) + '" height="' + (y(band[0]) - y(band[1])) + '" fill="var(--band)"/>' +
      '<text x="' + (W - R - 4) + '" y="' + (y(band[1]) + 13) + '" text-anchor="end" font-size="' + FS + '" fill="var(--green-ink)" font-family="var(--sans)">' + L.chartBand + '</text>';
    var span = hi - lo, stepV = span > 100 ? 40 : span > 40 ? 20 : span > 12 ? 4 : 2;
    for (var v = Math.ceil(lo / stepV) * stepV; v <= hi; v += stepV) {
      out += '<line x1="' + Lp + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)" />';
      out += '<text x="' + (Lp - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="' + FS + '" fill="var(--ink-3)" font-family="var(--mono)">' + v + '</text>';
    }
    [0, 6, 12, 18, 24].forEach(function (m) {
      var anchor = m === 0 ? "start" : m === 24 ? "end" : "middle";
      out += '<text x="' + x(m) + '" y="' + (Hh - 6) + '" text-anchor="' + anchor + '" font-size="' + FS + '" fill="var(--ink-3)" font-family="var(--mono)">' + (m === 0 ? L.start : m + (narrow ? "" : L.chartM)) + '</text>';
    });
    if (main === "oil") out += '<line x1="' + Lp + '" x2="' + (W - R) + '" y1="' + y(100) + '" y2="' + y(100) + '" stroke="var(--ink-3)" stroke-dasharray="2 4"/><text x="' + (W - R - 4) + '" y="' + (y(100) - 6) + '" text-anchor="end" font-size="' + FS + '" fill="var(--ink-3)" font-family="var(--sans)">' + L.oilStart + '</text>';
    if (main === "res") out += '<line x1="' + Lp + '" x2="' + (W - R) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--red)" stroke-dasharray="4 4"/><text x="' + (Lp + 6) + '" y="' + (y(0) - 6) + '" font-size="' + FS + '" fill="var(--red-ink)" font-family="var(--sans)">' + L.chartZero + '</text>';
    if (gs) out += '<path d="' + gs.map(function (vv, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(vv).toFixed(1); }).join("") + '" fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/>';
    if (H.length === 1 && !fc.length) out += '<text x="' + ((Lp + W - R) / 2) + '" y="' + (Tp + (Hh - Tp - B) / 2 + 30) + '" text-anchor="middle" font-size="' + FS + '" fill="var(--ink-3)" font-family="var(--sans)">' + L.chartEmpty + '</text>';
    series.forEach(function (s, si) {
      var d = "";
      H.forEach(function (h, i) {
        if (i === 0) d += "M" + x(h.m) + " " + y(h[s.k]);
        else if (s.step) d += "H" + x(h.m) + "V" + y(h[s.k]);
        else d += "L" + x(h.m) + " " + y(h[s.k]);
      });
      out += '<path d="' + d + '" fill="none" stroke="' + s.c + '" stroke-width="' + s.w + '" stroke-linejoin="round" stroke-linecap="round"/>';
      var last = H[H.length - 1];
      if (si === 0 && fc.length) {
        var fd = "M" + x(last.m) + " " + y(last[s.k]) + fc.map(function (f) { return "L" + x(f.m) + " " + y(f[s.k]); }).join("");
        out += '<path d="' + fd + '" fill="none" stroke="' + s.c + '" stroke-width="2.2" stroke-dasharray="3 5" stroke-linecap="round" opacity=".75"/>';
        var lf = fc[fc.length - 1];
        out += '<circle cx="' + x(lf.m) + '" cy="' + y(lf[s.k]) + '" r="3.5" fill="var(--surface)" stroke="' + s.c + '" stroke-width="2"/>';
      }
      out += '<circle cx="' + x(last.m) + '" cy="' + y(last[s.k]) + '" r="4" fill="' + s.c + '"/>';
    });
    svg.innerHTML = out;
    var lg = {
      infl: '<span><i class="sw-infl"></i>' + L.lg.infl + '</span><span><i class="sw-rate"></i>' + L.lg.rate + '</span>',
      unemp: '<span><i class="sw-unemp"></i>' + L.lg.unemp + '</span>',
      res: '<span><i class="sw-res"></i>' + L.lg.res + '</span>',
      oil: '<span><i class="sw-oil"></i>' + L.lg.oil + '</span>'
    }[chartMode];
    if (fc.length) lg += '<span><i class="sw-fc"></i>' + L.lg.fc + '</span>';
    if (gs) lg += '<span><i class="sw-ghost"></i>' + L.lg.ghost(ghost.who, ghost.n) + '</span>';
    $("#legend").innerHTML = lg;
  }

  // ---------- итог ----------
  function summary() {
    var u = 0; H.slice(1).forEach(function (h) { u += h.unemp; });
    return {
      who: "me", g: M.grade(S), score: S.score, inBand: S.inBand, deval: S.deval, price: S.price, avgU: u / P.months, tot: S.tot,
      s: { infl: H.map(function (h) { return h.infl; }), unemp: H.map(function (h) { return h.unemp; }), res: H.map(function (h) { return h.res; }), rate: H.map(function (h) { return h.rate; }) }
    };
  }
  var cur = null;
  function finish() {
    S.over = true;
    var sm = summary(), list = attempts[key()] = attempts[key()] || [];
    sm.n = list.filter(function (a) { return a.who !== "friend"; }).length + 1;
    list.push(sm);
    S.grade = sm.g;
    cur = { sm: sm, prev: ghost, shared: false };
    renderAll();
    renderResult();
    openResult();
  }

  function renderResult() {
    if (!cur) return;
    var L = t(), sm = cur.sm, g = sm.g, gl = g.charAt(0);
    var gEl = $("#grade"); gEl.textContent = gl; gEl.className = "grade g-" + gl;
    $("#r-kicker").textContent = (cur.shared ? L.kickerShared : L.kicker)(L.diffName[cur.diff || cfg.diff]);
    $("#r-title").textContent = L.grade[g][0];
    $("#r-text").textContent = L.grade[g][1];
    $("#r-band").textContent = sm.inBand + (lang() === "ru" ? " из 24" : " / 24");
    $("#r-score").textContent = fmt(sm.score, 0);
    $("#r-price").textContent = fmt(sm.price) + " ₼";
    $("#r-extra").textContent = cur.shared ? "" : L.extra(S);
    $("#replay-label").textContent = cur.shared ? L.replayShared : L.replay;
    $("#share").hidden = !!cur.shared;
    $("#close").hidden = !!cur.shared;
    $("#share-status").textContent = "";
    drawMini(sm, cur.prev);
    // откуда очки
    var b = $("#r-break");
    if (sm.tot) {
      var k = L.brk, rows = [], uokN = Math.round(sm.tot.uok), dvN = Math.round(-sm.tot.deval / 15);
      rows.push([k.band(sm.inBand), sm.tot.band]);
      if (sm.tot.out) rows.push([k.out, sm.tot.out]);
      rows.push([k.uok(uokN), sm.tot.uok]);
      if (sm.tot.uhigh) rows.push([k.uhigh, sm.tot.uhigh]);
      if (sm.tot.deval) rows.push([k.deval(dvN), sm.tot.deval]);
      b.innerHTML = "<h3>" + L.breakTitle + "</h3><ul>" + rows.map(function (r) { return '<li><span>' + r[0] + '</span><b class="num ' + (r[1] >= 0 ? "pos" : "neg") + '">' + pf(r[1]) + "</b></li>"; }).join("") +
        '<li class="tot"><span>' + k.total + '</span><b class="num">' + fmt(sm.score, 0) + "</b></li></ul>";
      b.hidden = false;
    } else b.hidden = true;
    // сравнение
    var c = $("#r-compare"), p = cur.prev;
    if (p && !cur.shared) {
      var R2 = L.cmpRows, vals = function (a) { return [a.g.charAt(0), fmt(a.score, 0), String(a.inBand), String(a.deval), fmt(a.price), a.avgU != null ? pct(a.avgU) : "–"]; };
      var va = vals(p), vb = vals(sm);
      c.innerHTML = "<h3>" + L.cmpTitle + "</h3><table><thead><tr><th></th><th>" + L.cmpCol(p) + "</th><th>" + L.cmpCol(sm) + "</th></tr></thead><tbody>" +
        R2.map(function (r, i) { return "<tr><th>" + r + '</th><td class="num">' + va[i] + '</td><td class="num">' + vb[i] + "</td></tr>"; }).join("") + "</tbody></table>" +
        '<p class="cmp-sum">' + L.cmpBetter(Math.round(sm.score) - Math.round(p.score)) + "</p>";
      c.hidden = false;
    } else { c.innerHTML = ""; c.hidden = true; }
  }

  function drawMini(sm, prev) {
    var W = 480, Hh = 120, Lp = 8, R = 8, Tp = 10, B = 10, lo = 0, hi = 10, L = t();
    var a = sm.s.infl, pv = prev && prev.s ? prev.s.infl : null;
    a.concat(pv || []).forEach(function (v) { lo = Math.min(lo, Math.floor(v - 0.5)); hi = Math.max(hi, Math.ceil(v + 0.5)); });
    var x = function (m) { return Lp + (W - Lp - R) * m / P.months; };
    var y = function (v) { return Tp + (Hh - Tp - B) * (1 - (v - lo) / (hi - lo)); };
    var path = function (s) { return s.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(""); };
    $("#r-chart").innerHTML = '<rect x="' + Lp + '" y="' + y(6) + '" width="' + (W - Lp - R) + '" height="' + (y(2) - y(6)) + '" rx="6" fill="var(--band)"/>' +
      '<text x="' + (W - R - 6) + '" y="' + (y(6) + 16) + '" text-anchor="end" font-size="13" fill="var(--green-ink)" font-family="var(--sans)">' + L.chartBand + '</text>' +
      (pv ? '<path d="' + path(pv) + '" fill="none" stroke="var(--ink-3)" stroke-width="2.2" stroke-dasharray="5 5" opacity=".75"/>' : "") +
      '<path d="' + path(a) + '" fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    $("#r-legend").innerHTML = pv && !cur.shared ? '<span><i class="sw-infl"></i>' + L.cmpCol(sm) + '</span><span><i class="sw-ghost"></i>' + L.cmpCol(prev) + '</span>' : "";
  }

  // ---------- поделиться: результат и сценарий в ссылке ----------
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
  function shareUrl(sm) {
    var o = { v: 2, g: sm.g, s: Math.round(sm.score), b: sm.inBand, d: sm.deval, p: Math.round(sm.price * 10), u: Math.round(sm.avgU * 10), df: cfg.diff, sd: cfg.seed, i: sm.s.infl.map(function (v) { return Math.round(v * 10); }) };
    return location.href.split(/[?#]/)[0] + "?r=" + b64e(JSON.stringify(o)) + "&lang=" + lang();
  }
  function share() {
    var sm = cur.sm, url = shareUrl(sm), text = t().shareText(sm.g.charAt(0), sm.inBand, Math.round(sm.score)), st = $("#share-status");
    if (navigator.share) { navigator.share({ title: "Central Bank Chair", text: text, url: url }).catch(function () {}); return; }
    var full = text + " " + url;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(function () { st.textContent = t().copied; }, function () { st.textContent = full; });
    else st.textContent = full;
  }
  function readShared() {
    try {
      var q = new URLSearchParams(location.search).get("r"); if (!q) return null;
      var o = JSON.parse(b64d(q));
      if (!o || !(o.df in M.DIFF) || !Array.isArray(o.i) || o.i.length !== 25 || ["A", "B1", "B2", "C", "D"].indexOf(o.g) < 0) return null;
      return { who: "friend", g: o.g, score: +o.s, inBand: +o.b, deval: +o.d, price: o.p / 10, avgU: o.u != null ? o.u / 10 : null, diff: o.df, seed: o.sd >>> 0, s: { infl: o.i.map(function (v) { return v / 10; }) } };
    } catch (e) { return null; }
  }

  // ---------- окно итога ----------
  var lastFocus = null;
  function openResult() {
    lastFocus = document.activeElement;
    $("#result").classList.add("open");
    ["#main", "header.top", "footer"].forEach(function (q) { var el = $(q); if (el) el.inert = true; });
    document.body.style.overflow = "hidden";
    $("#replay").focus();
  }
  function closeResult(restore) {
    var r = $("#result"); if (!r.classList.contains("open")) return;
    r.classList.remove("open");
    ["#main", "header.top", "footer"].forEach(function (q) { var el = $(q); if (el) el.inert = false; });
    document.body.style.overflow = "";
    if (restore !== false && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function setControls(on) {
    $("#rate").disabled = !on;
    $$("[data-step]").forEach(function (b) { b.disabled = !on; });
    $("#go-label").textContent = on ? t().go : t().again;
    $("#go-icon").textContent = on ? "→" : "↻";
  }
  function replay() {
    var c = cur;
    if (c && c.shared) { attempts[c.sm.seed + ":" + c.sm.diff] = [c.sm]; newGame({ seed: c.sm.seed, diff: c.sm.diff }); }
    else newGame({ seed: cfg.seed, diff: cfg.diff });
    cur = null;
    $("#go").focus();
  }
  function toggleRules(force) {
    var p = $("#rules"), b = $("#rules-btn"), open = force != null ? force : p.hidden;
    p.hidden = !open; b.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && force) p.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- управление ----------
  document.addEventListener("DOMContentLoaded", function () {
    var rate = $("#rate");
    rate.addEventListener("input", updateRate);
    $$("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () { rate.value = clamp(parseFloat(rate.value) + parseFloat(b.dataset.step), 0, 20); updateRate(); });
    });
    $("#go").addEventListener("click", function () { if (S.over) { newGame({ diff: cfg.diff }); } else step(); });
    $("#again").addEventListener("click", function () { cur = null; newGame({ diff: cfg.diff }); $("#go").focus(); });
    $("#replay").addEventListener("click", replay);
    $("#close").addEventListener("click", function () { closeResult(); });
    $("#share").addEventListener("click", share);
    $("#result").addEventListener("click", function (e) { if (e.target === this && !(cur && cur.shared)) closeResult(); });
    document.addEventListener("keydown", function (e) {
      if (!$("#result").classList.contains("open")) return;
      if (e.key === "Escape") { e.preventDefault(); if (cur && cur.shared) { cur = null; } closeResult(); return; }
      if (e.key === "Tab") {
        var f = $$(".result-card button").filter(function (x) { return !x.hidden; });
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    $("#news").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "show") { renderResult(); openResult(); } else { newGame({ diff: cfg.diff }); $("#go").focus(); }
    });
    $("#pts").addEventListener("click", function (e) { if (e.target.closest("[data-act=rules]")) toggleRules(true); });
    $("#rules-btn").addEventListener("click", function () { toggleRules(); });
    $("#restart").addEventListener("click", function () {
      if (S.m > 0 && !S.over && !confirm(t().restartAsk)) return;
      newGame({ diff: cfg.diff });
    });
    $$("[data-diff]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.diff === cfg.diff) return;
        if (S.m > 0 && !S.over && !confirm(t().diffAsk)) return;
        newGame({ diff: b.dataset.diff });
      });
    });
    var ticks = $("#dial-ticks");
    if (ticks) { var tk = ""; for (var q = 0; q <= 20; q += 5) { var a = Math.PI - q / 20 * Math.PI; tk += '<line x1="' + (180 + 98 * Math.cos(a)).toFixed(1) + '" y1="' + (160 - 98 * Math.sin(a)).toFixed(1) + '" x2="' + (180 + 88 * Math.cos(a)).toFixed(1) + '" y2="' + (160 - 88 * Math.sin(a)).toFixed(1) + '" stroke="#6b675e" stroke-width="2" stroke-linecap="round"/>'; } ticks.innerHTML = tk; }
    $$(".chart-tabs button").forEach(function (b) {
      b.addEventListener("click", function () {
        chartMode = b.dataset.mode;
        $$(".chart-tabs button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        drawChart();
      });
    });
    document.addEventListener("kc-lang", function () { renderAll(); if (cur) renderResult(); });

    shared = readShared();
    if (shared) {
      newGame({ seed: shared.seed, diff: shared.diff });
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      cur = { sm: shared, prev: null, shared: true, diff: shared.diff };
      renderResult();
      openResult();
    } else newGame();
  });
})();
