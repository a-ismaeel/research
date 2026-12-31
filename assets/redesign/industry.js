/* Shared engine for an industry infographic: the industry as one business,
   the companies side by side, then one company at a time. Reads
   window.SECTOR (written by redesign/sector_data.py inside the build).
   Every sentence that quotes a figure computes it here. Telecom keeps its
   own hand-tuned script; this one serves every other sector.

   One script, two languages: every visible string is tr(English, Arabic),
   and labels that come with the data go through w(), which reads the word
   list the Arabic page carries (redesign/sector_ar.py).

   The written commentary sits in the HTML, in #says. Each box moves beside
   the chart it names. A sector without commentary keeps two charts a row. */
(function () {
  const C = window.Charts, F = C.F, S = window.SECTOR;
  const AR = document.documentElement.lang === "ar";
  const tr = (en, ar) => AR ? ar : en;
  // Labels name billions where they hold an amount; a page in millions says so.
  const inUnit = s => S.unit === "B" || typeof s !== "string" ? s : s.replace(`${S.currency.code} billions`, `${S.currency.code} millions`).replace("بمليارات", "بملايين");
  const w = s => inUnit(AR ? (window.WORDS || {})[s] || s : s);
  const Y = S.years, E = S.entities, N = Y.length, L = N - 1, P = L - 1;
  const CO = S.companies.map(c => ({ ...c, name: w(c.name), full: w(c.full), listed: w(c.listed) })), I = E.industry;
  // Part 3 may reach further back than the industry can: a company that joins
  // with a short record shortens the totals, not the others' own history.
  const H = {};
  CO.forEach(c => { const h = S.history && S.history[c.key]; H[c.key] = h ? { ...h.e, Y: h.years } : E[c.key]; });
  // One listed company: its accounts are the industry, so the page is Part 1
  // alone, with no side-by-side and no company picker.
  const SOLO = CO.length === 1;
  // The companies Part 1 adds up. Usually all of them; "totals" names the
  // ones a mixed sector's industry sheet sums, and the rest join in Part 2.
  // Companies that joined after the first year. Growth in that year counts
  // only the companies present on both sides wherever a sentence quotes it.
  const JOINED = S.joined || {}, MANY = CO.length > 4;
  // Past six companies a ranked chart outgrows the box beside it, so in Part 2
  // the commentary goes above and the chart takes the full width.
  const BIG = CO.length > 6, TOP = 5;
  const TC = S.totals ? CO.filter(c => S.totals.includes(c.key)) : CO, inT = c => TC.includes(c);
  // Education's total is its two school companies and has its own words. Elsewhere
  // the total is the industry, and the companies left out are named.
  const SCH = S.totals && S.slug === "education", OUT = CO.filter(c => !inT(c));
  const $ = id => document.getElementById(id);
  // The market's currency: code and largest unit, and the Arabic forms.
  const CU = S.currency, MM = !F.big(), bigUnit = MM ? tr(`${CU.code} millions`, `بملايين ${CU.pl}`) : tr(`${CU.code} billions`, `بمليارات ${CU.pl}`);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const IND = { c: css("--ind"), deep: css("--ind-deep"), soft: css("--ind-soft") };
  const num = n => ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || n;
  const nm = TC.length === 2 ? "both" : `all ${num(TC.length)}`;
  const allAr = ["", "الشركة", "الشركتان", "الشركات الثلاث", "الشركات الأربع", "الشركات الخمس", "الشركات الست", "الشركات السبع", "الشركات الثماني", "الشركات التسع", "الشركات العشر", "الشركات الإحدى عشرة", "الشركات الاثنتا عشرة", "الشركات الثلاث عشرة", "الشركات الأربع عشرة", "الشركات الخمس عشرة", "الشركات الست عشرة", "الشركات السبع عشرة", "الشركات الثماني عشرة", "الشركات التسع عشرة", "الشركات العشرون", "الشركات الإحدى والعشرون"][TC.length];
  if (!allAr) throw new Error("no Arabic for this many companies: " + TC.length);
  const yearsAr = n => ["", "عام واحد", "عامان", "ثلاثة أعوام", "أربعة أعوام", "خمسة أعوام", "ستة أعوام", "سبعة أعوام", "ثمانية أعوام"][n] || `${n} عاماً`;
  const ofYears = n => n === 2 ? "عامين" : `${n} ${n <= 10 ? "أعوام" : "عاماً"}`;     // 3 من 5 أعوام

  // ---- color helpers: deep and soft tones of each company color ----
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, w) => "#" + hex(h).map((v, i) => Math.round(v + (hex(t)[i] - v) * w).toString(16).padStart(2, "0")).join("");
  CO.forEach(c => { c.deep = mix(c.c, "#000000", 0.38); c.soft = mix(c.c, "#ffffff", 0.6); });

  // ---- derived series ----
  const div = (a, b) => a.map((v, i) => (v == null || b[i] == null || !b[i]) ? null : v / b[i]);
  const growth = a => a.map((v, i) => i && a[i - 1] > 0 && v != null ? v / a[i - 1] - 1 : null);
  const cagr = a => { const i0 = a.findIndex(v => v > 0), n = a.length - 1; return i0 < 0 || i0 === n ? null : Math.pow(a[n] / a[i0], 1 / (n - i0)) - 1; };
  const nz = v => v || 0;
  const capexCfg = S.capex ? { ...S.capex, title: w(S.capex.title), unit: w(S.capex.unit) } : { key: "capex", pct: "capex_rev",
    title: tr("Capital expenditure", "الإنفاق الرأسمالي"),
    unit: bigUnit + tr(", property, plant and equipment. Line under the years is % of revenue, including intangible assets.", "، للممتلكات والآلات والمعدات. السطر أسفل الأعوام هو النسبة من الإيرادات، شاملةً الأصول غير الملموسة.") };
  const ownCapex = capexCfg.key !== "capex";                       // the fleet, not property
  const ops = (S.ops || []).map(o => ({ ...o, title: w(o.title), unit: w(o.unit), strip: o.strip && { ...o.strip, name: w(o.strip.name) } }));
  const MIX = S.mix && { title: w(S.mix.title), parts: S.mix.parts.map(([k, n]) => [k, w(n)]), optional: S.mix.optional };
  const mixOf = key => { const m = S.mix_by && S.mix_by[key]; return m ? { title: w(m.title), parts: m.parts.map(([k, n]) => [k, w(n)]), optional: m.optional } : MIX; };
  const LINE = S.compare_line && { ...S.compare_line, title: w(S.compare_line.title), unit: w(S.compare_line.unit) };
  new Set([...Object.values(E), ...Object.values(H)]).forEach(e => {
    e.Y = e.Y || Y;
    const L = e.Y.length - 1;
    e.gm = div(e.gross, e.revenue); e.em = div(e.ebitda, e.revenue); e.nm = div(e.np, e.revenue);
    e.g = growth(e.revenue);
    e.divs = e.div_paid.map(v => v == null ? 0 : -v);
    const cx = e[capexCfg.key] || [];
    e.capexp = cx.map(v => v == null ? null : Math.abs(v));
    e.capexpct = capexCfg.pct === "capex_rev" ? e.capex_rev : (e[capexCfg.pct] || []);
    e.debtshare = e.debt.map((d, i) => (d == null || e.equity[i] == null) ? null : d / (d + e.equity[i]));
    // A start-up year, revenue under a tenth of the latest, makes any ratio
    // to revenue meaningless (one club, a margin of -2,000%), so those years
    // carry no margin and no capital intensity.
    e.early = e.revenue.map(v => v != null && e.revenue[L] > 0 && v < 0.1 * e.revenue[L]);
    ["gm", "em", "nm", "capexpct"].forEach(k => { e[k] = e[k].map((v, i) => e.early[i] ? null : v); });
  });
  // An industry operating total only counts years in which every company
  // that discloses the figure today also disclosed it then; otherwise a
  // company starting to report would show up as growth.
  (S.ops || []).flatMap(o => [o.key, o.strip && o.strip.key]).concat(S.kpi ? [S.kpi.key] : []).filter(Boolean).forEach(k => {
    if (!I[k]) return;
    const disc = TC.filter(c => E[c.key][k] && E[c.key][k][L] != null);
    I[k] = I[k].map((v, i) => disc.every(c => E[c.key][k][i] != null) ? v : null);
  });
  const Y1 = Math.max(0, ...Object.values(JOINED).map(y => Y.indexOf(y)));   // the first year every company is in
  const gone = i => TC.filter(c => i && E[c.key].revenue[i - 1] > 0 && E[c.key].revenue[i] == null);
  I.like = I.g.map((g, i) => {
    if (!i || !Object.values(JOINED).includes(Y[i]) && !gone(i).length) return g;
    const both = TC.filter(c => E[c.key].revenue[i - 1] > 0 && !gone(i).includes(c)), t = j => both.reduce((a, c) => a + E[c.key].revenue[j], 0);
    return t(i) / t(i - 1) - 1;
  });
  I.jump = I.g; I.g = I.like;   // a company joining the total is never shown as growth
  const money = v => F.money(v);
  const counted = v => { const k = Math.round(Math.abs(v)) % 100; return " " + (k >= 3 && k <= 10 ? CU.few : k >= 11 ? CU.many : CU.ar); };   // 5 ريالات, 60 ريالاً, 100 ريال
  const inCur = s => tr(`${CU.code} ${s}`, `${s} ${CU.ar}`);
  const th = tr("k", " ألف"), few = (v, one, many) => { const k = Math.round(Math.abs(v)); return k % 100 >= 3 && k % 100 <= 10 ? many : one; };
  const tone = v => v >= 0 ? "var(--pos)" : "var(--neg)";
  const FMT = {
    pct: F.pct, pct0: F.pct0, k: v => F.n(v / 1000, 1) + th, k1: v => F.n(v / 1000, 1),
    m: v => F.n(v / 1e6, 1) + tr("m", " مليون"), n0: v => F.int(v), b1: v => F.n(v / 1e9, 1),
    m1: v => F.n(v / 1e6, 1), bsar: v => money(v / 1e6), msar: v => inCur(F.n(v / 1e6, 1) + tr("M", " مليون")),
    mt: v => F.n(v / 1e6, 2) + tr("m tons", " مليون طن"), kt: v => F.n(v / 1000, 1) + tr("k tons a day", " ألف طن يومياً"),
    sar0: v => tr(CU.code + " " + F.int(v), F.int(v) + counted(v)), x: F.x,
    cur1: v => inCur(F.n(v, 1)), cur3: v => inCur(F.n(v, 3)), n1: v => F.n(v, 1), m2: v => F.n(v / 1e6, 2) + tr("m", " مليون"), n2: v => F.n(v, 2), n3: v => F.n(v, 3), mon: v => money(v),
  };
  // A strip value in a sentence: the strip itself drops the unit, prose cannot.
  const stripTxt = (f, v) => f === "m1" ? FMT.msar(v) : f === "k1" ? inCur(FMT.k(v)) : FMT[f](v);
  const stripName = o => o.strip.name.split(/[,،]/)[0];
  // A sentence written with the sector's settings: {subsidy|mon|L} is that
  // series in the latest year, {L} the year itself, P the year before.
  const at = y => y === "L" ? L : y === "P" ? P : Y.indexOf(+y);
  const quote = s => w(s).replace(/\{(\w+)\|(\w+)\|(\w+)\}/g, (_, k, f, y) => FMT[f](I[k][at(y)])).replace(/\{([LP])\}/g, (_, y) => Y[at(y)]);
  const listOf = a => AR ? a.join(" و") : a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const best = (vals, dir = 1) => { let k = -1; vals.forEach((v, i) => { if (v != null && (k < 0 || dir * v > dir * vals[k])) k = i; }); return k; };
  const last = k => CO.map(c => E[c.key][k] ? E[c.key][k][L] : null);

  // ---- page scaffolding ----
  const says = [...document.querySelectorAll("#says > .say")];
  const sayFor = (id, co) => says.find(n => n.dataset.say === id && (n.dataset.co || "") === (co || ""));
  const card = (id, title, note) => cardHtml(id, title, S.captions && S.captions[id] ? w(S.captions[id]) : note);
  const cardHtml = (id, title, note) =>
    `<div class="card" data-id="${id}"><h3>${title}</h3><p class="find" id="f-${id}"></p><div class="chart" id="c-${id}"></div>${note ? `<p class="note">${note}</p>` : ""}<div class="legend" id="l-${id}"></div></div>`;
  const legend = (id, items) => { const n = $("l-" + id); if (n) n.innerHTML = items.map(([c, t, cls]) => `<span><i class="${cls || ""}" style="background:${c}"></i>${t}</span>`).join(""); };

  // Cards into a grid. With commentary: chart left, its box right. Without:
  // two charts a row, and the odd one out takes the full width.
  const wide = c => c.replace('class="card"', 'class="card wide"');
  const above = cards => cards.map(c => { const id = c.match(/data-id="([^"]+)"/)[1];
    return sayFor(id) ? `<div class="over wide"><div data-slot="${id}"></div>${c}</div>` : wide(c); }).join("");
  const grid = (cards, co) => {
    const id = c => c.match(/data-id="([^"]+)"/)[1];
    if (cards.some(c => sayFor(id(c), co))) return cards.map(c => sayFor(id(c), co) ? c + `<div data-slot="${id(c)}"></div>` : wide(c)).join("");
    return cards.map((c, i) => i === cards.length - 1 && i % 2 === 0 ? wide(c) : c).join("");
  };
  const fill = (host, co) => host.querySelectorAll("[data-slot]").forEach(s => s.replaceWith(sayFor(s.dataset.slot, co)));

  const T1 = {
    rev: [tr("Revenue and growth", "الإيرادات والنمو"), bigUnit + tr(". Line under the years is growth on the prior year.", ". السطر أسفل الأعوام هو النمو عن العام السابق.") +
      (YG => YG.length ? tr(` ${YG.join(" and ")} compares only the companies with revenue in both years.`, ` نمو ${YG.join(" و")} محسوب للشركات التي لها إيرادات في العامين فقط.`) : "")(Y.filter((_, i) => i < Y.length - 1 && gone(i).length))],
    mrg: tr("Margins", "الهوامش"), ofRev: tr("% of revenue.", "% من الإيرادات."),
    roic: [tr("Return on capital against its cost", "العائد على رأس المال مقابل تكلفته"),
      tr("Shaded green where ROIC beats WACC (dashed), red where it falls short.", "المساحة الملونة حيث يتجاوز العائد التكلفة (الخط المتقطع)، والحمراء حيث يقل عنها.")],
    fcf: tr("Free cash flow", "التدفق النقدي الحر"), dv: tr("Dividends paid", "التوزيعات المدفوعة"),
    bnOnly: bigUnit + ".", ind: SCH ? tr("Two schools", "شركتا المدارس") : tr("Industry", "القطاع"),
    r: tr("ROIC", "العائد"), c: tr("WACC", "التكلفة"),
  };
  // Operating charts the industry can add up. A figure one company does not
  // publish, or only started to, is shown by company instead (part1: false).
  const indOps = ops.map((o, j) => ({ o, j })).filter(x => x.o.part1 !== false);
  const opCard = x => x ? [card("op" + x.j, x.o.title, x.o.unit)] : [];
  const hasVal = I.ev_ebitda.filter(v => v != null).length >= 2;
  // Charts only this sector has, each placed after the chart it names.
  const withExtra = cards => (S.extra || []).reduce((a, x) => {
    const i = a.findIndex(c => c.includes(`data-id="${x.after}"`));
    if (i >= 0) a.splice(i + 1, 0, card(x.id, w(x.title), w(x.unit)));
    return a;
  }, cards);
  const p1 = withExtra([
    card("rev", ...T1.rev),
    card("mrg", T1.mrg, tr("% of revenue. Net margin is on profit from continuing operations.", "% من الإيرادات. هامش صافي الربح محسوب على ربح العمليات المستمرة.")),
    card("100", S.per100 ? w(S.per100.title) : tr(`Where each ${CU.code} 100 of revenue goes`, `أين تذهب كل 100 ${CU.ar} من الإيرادات`), ""),
    ...opCard(indOps[0]),
    ...(SOLO && MIX ? [card("mix", MIX.title, T1.ofRev)] : []),
  ]);
  const p1b = withExtra([
    card("roic", I.wacc.some(v => v != null) ? T1.roic[0] : tr("Return on invested capital", "العائد على رأس المال المستثمر"),
      I.wacc.some(v => v != null) ? T1.roic[1] : tr("After-tax operating profit as a share of the capital invested.", "الربح التشغيلي بعد الزكاة والضريبة نسبةً إلى رأس المال المستثمر.")),
    card("capex", capexCfg.title, capexCfg.unit),
    card("fcf", tr("Free cash flow and what was paid out", "التدفق النقدي الحر وما وُزِّع منه"), T1.bnOnly),
    card("cap", tr("Capital structure", "هيكل رأس المال"), bigUnit + tr(", book values. Labels are each part's share.", "، بالقيم الدفترية. الأرقام على الأعمدة هي حصة كل جزء.")),
    ...opCard(indOps[1]),
    ...(hasVal ? [card("val", tr("What the market pays", "ما يدفعه السوق"), SOLO && !CO[0].listed ? tr("Enterprise value to EBITDA at year end. Line under the years is P/E.", "قيمة المنشأة إلى EBITDA في نهاية العام. السطر أسفل الأعوام هو مكرر الربحية.")
      : tr("Enterprise value to EBITDA at year end, for years in which every company was listed. Line under the years is P/E.",
      "قيمة المنشأة إلى EBITDA في نهاية العام، للأعوام التي كانت فيها كل الشركات مدرجة. السطر أسفل الأعوام هو مكرر الربحية."))] : []),
  ]);

  const p2 = [
    SCH ? card("share", tr("Who takes the school revenue", "من يستحوذ على إيرادات المدارس"), tr("% of the two school companies' combined revenue.", "% من مجموع إيرادات شركتي المدارس."))
      : card("share", tr("Who takes the revenue", "من يستحوذ على الإيرادات"), tr("% of the companies' combined revenue.", "% من مجموع إيرادات الشركات.")),
    card("roicco", tr("Return on invested capital", "العائد على رأس المال المستثمر"), MANY ? tr(`Industry: ${F.pct(I.roic[L])}.`, `القطاع: ${F.pct(I.roic[L])}.`) : SCH ? tr("Dashed line is the two school companies together.", "الخط المتقطع هو شركتا المدارس معاً.") : tr("Dashed line is the industry.", "الخط المتقطع هو القطاع.")),
    card("db", tr(`Return against cost of capital, FY${Y[L]}`, `العائد مقابل تكلفة رأس المال، ${Y[L]}`), ""),
    card("ebm", tr("EBITDA margin", "هامش EBITDA"), T1.ofRev),
    card("cxi", ownCapex ? capexCfg.title + tr(", against revenue", "، نسبةً إلى الإيرادات") : tr("Capital spending intensity", "كثافة الإنفاق الرأسمالي"), T1.ofRev),
    ...(LINE ? [card("cl", LINE.title, LINE.unit)] : []),
    card("evco", tr("What the market pays", "ما يدفعه السوق"), tr("EV / EBITDA at year end, from each listing.", "قيمة المنشأة إلى EBITDA في نهاية العام، منذ إدراج كل شركة.")),
    card("cash", tr(`Cash in, cash out, FY${Y[L]}`, `النقد الداخل والخارج، ${Y[L]}`), bigUnit + "."),
  ];

  const part = n => `<div class="num">${tr("PART", "القسم")} ${n}</div>`;
  const head1 = SOLO
    ? `<div class="num">${tr("ONE COMPANY", "شركة واحدة")}</div><h2>${CO[0].name}${tr(", ", "، ")}<em>${tr("the whole listed industry", "كل القطاع المدرج")}</em></h2>
      <p>${CO[0].full}${tr(CO[0].full.endsWith(".") ? "" : ".", ".")} ${CO[0].listed ? `${tr("Listed", "أُدرجت في")} ${CO[0].listed}. ` : ""}${tr("Every chart is its accounts.", "كل الرسوم من قوائمها المالية.")}</p>`
    : `${part(1)}<h2>${tr("The industry, <em>as one business</em>", "القطاع، <em>كشركة واحدة</em>")}</h2>
      <p>${SCH ? tr("The two companies that only run schools, added together. The other two do different work and join in Part 2.", "الشركتان اللتان تديران المدارس فقط، مجموعتين معاً. أما الشركتان الأخريان فنشاطهما مختلف، وتنضمان في القسم 2.") : OUT.length ? tr(`${TC.length} companies added together. ${listOf(OUT.map(c => c.name))} ${OUT.length === 1 ? "is" : "are"} not in these totals and ${OUT.length === 1 ? "joins" : "join"} in Part 2.`, `${allAr} ${TC.length === 2 ? "مجموعتين" : "مجموعةً"} معاً. ولا تدخل ${listOf(OUT.map(c => c.name))} في هذه المجاميع، وتظهر في القسم 2.`) : tr(`${CO.length} companies added together. No company names until Part 2.`, `${allAr} ${CO.length === 2 ? "مجموعتين" : "مجموعةً"} معاً. لا أسماء شركات قبل القسم 2.`)}</p>`;
  if (SCH) document.querySelectorAll(".tiers .tier small")[0].textContent = tr("the school companies as one", "شركتا المدارس كشركة واحدة");
  if (SOLO) document.querySelectorAll(".tiers").forEach(n => n.remove());
  $("app").innerHTML = `
  <section class="part" id="industry">
    <div class="parth"><div>${head1}</div></div>
    <div class="kpis" id="ind-kpis"></div>
    ${tr("", '<p class="subp">EBITDA هي الأرباح قبل الفوائد والزكاة والضريبة والإهلاك والإطفاء.</p>')}
    <div class="grid">${grid(p1)}</div>
    <h3 class="subh">${hasVal ? tr("Capital, returns and <em>what the market paid</em>", "رأس المال والعوائد <em>وما دفعه السوق</em>") : tr("Capital, returns and <em>cash</em>", "رأس المال والعوائد <em>والنقد</em>")}</h3>
    <p class="subp">${tr("What the business ties up, what it earns on it, and what it hands back.", "كم يحتاج النشاط من رأس مال، وكم يكسب عليه، وكم يعيد إلى المساهمين.")}</p>
    <div class="grid">${grid(p1b)}</div>
    <p class="know" id="know"></p>
    <div class="takes" id="takes"></div>
  </section>` + (SOLO ? "" : `
  <section class="part" id="compare">
    <div class="parth"><div>${part(2)}<h2>${tr("Side by side, <em>who leads on what</em>", "جنباً إلى جنب، <em>من يتقدم وفي ماذا</em>")}</h2>
      <p>${tr(`The same measures for each company. FY${Y[L]} first, then how the gaps opened.`, `المقاييس نفسها لكل شركة. عام ${Y[L]} أولاً، ثم كيف اتسعت الفجوات.`)}</p></div>
      ${new Set(CO.map(c => c.c)).size > 1 ? `<div class="legend" style="margin:0">${CO.map(c => `<span><i style="background:${c.c}"></i>${c.name}</span>`).join("")}</div>` : ""}</div>
    <div class="board" id="board"></div>
    <div class="grid" style="margin-top:14px">${BIG ? above(p2) : grid(p2)}</div>
  </section>
  <section class="part" id="company">
    <div class="parth"><div>${part(3)}<h2>${tr("One company, ", "شركة واحدة، ")}<em>${S.history ? tr("year by year", "عاماً بعد عام") : tr(num(N) + " years", yearsAr(N))}</em></h2>
      <p>${tr("Pick a company. Every chart below redraws for it.", "اختر شركة، وستُرسم كل الرسوم أدناه من جديد لها.")}</p></div></div>
    <div class="cotabs" role="tablist" id="cotabs"></div>
    <div id="cobody"></div>
  </section>`);
  fill($("app"));

  // ---- KPI tiles ----
  function kpis(host, e, color) {
    const L = e.Y.length - 1, P = L - 1;
    const d = (a, b) => (a == null || !b) ? null : a / b - 1;
    const amt = v => v == null ? { v: F.pct(null), u: "" } : ({ v: F.amt(v), u: MM ? inCur(tr("M", Math.abs(v) >= 100 ? few(v, "مليون", "ملايين") : "مليون")) : inCur(tr("B", "مليار")) });
    const tiles = [
      { l: tr("Revenue", "الإيرادات"), ...amt(e.revenue[L]), dv: d(e.revenue[L], e.revenue[P]), kind: "pct" },
      { l: "EBITDA", ...amt(e.ebitda[L]), dv: e.ebitda[P] > 0 ? d(e.ebitda[L], e.ebitda[P]) : null, kind: "pct" },
      { l: tr("Net profit", "صافي الربح"), ...amt(e.np[L]), dv: e.np[P] > 0 && e.np[L] >= 0 ? d(e.np[L], e.np[P]) : null, kind: "pct" },
      { l: tr("EBITDA margin", "هامش EBITDA"), v: e.em[L] == null ? F.pct(null) : F.n(e.em[L] * 100), u: e.em[L] == null ? "" : "%", dv: e.em[L] == null || e.em[P] == null ? null : e.em[L] - e.em[P], kind: "pts" },
      { l: tr("ROIC", "العائد على رأس المال"), v: e.roic[L] == null ? F.pct(null) : F.n(e.roic[L] * 100), u: e.roic[L] == null ? "" : "%", dv: e.wacc[L] == null || e.roic[L] == null ? null : e.roic[L] - e.wacc[L], kind: "spread" },
    ];
    if (S.kpi && e[S.kpi.key] && e[S.kpi.key][L] != null) {
      const k = S.kpi, v = e[k.key][L], share = k.fmt === "pct" || k.fmt === "pct0";
      const [n, unit] = k.fmt === "mt" ? [F.n(v / 1e6, 2), tr("m tons", "مليون طن")] : k.fmt === "kt" ? [F.n(v / 1000, 1), tr("k t/day", "ألف طن/يوم")]
        : k.fmt === "k" ? [F.n(v / 1000, 1), tr("k", "ألف")] : k.fmt === "m" ? [F.n(v / 1e6, 1), tr("m", "مليون")] : k.fmt === "bsar" || k.fmt === "mon" ? (({ v, u }) => [v, u])(amt(k.fmt === "mon" ? v : v / 1e6)) : share ? [F.n(v * 100, k.fmt === "pct0" ? 0 : 1), "%"] : [k.fmt === "count" ? F.int(v) : F.n(v), ""];
      tiles.push({ l: w(k.l), v: n, u: unit, dv: share ? (e[k.key][P] == null ? null : v - e[k.key][P]) : d(v, e[k.key][P]), kind: share ? "pts" : "pct" });
    }
    host.innerHTML = tiles.map(t => {
      const cls = t.dv == null || Math.abs(t.dv) < 0.0005 ? "flat" : t.dv > 0 ? "up" : "dn";
      const txt = t.dv == null ? (t.kind === "spread" && e.roic[L] != null ? tr("no WACC estimate", "لا تقدير للتكلفة") : tr("n/m", "لا ينطبق")) : t.kind === "pct" ? F.spct(t.dv) : t.kind === "pts" ? F.pts(t.dv) : `${F.pts(t.dv)} <span>${t.dv < 0 ? tr("against WACC", "مقابل تكلفته") : tr("over WACC", "فوق تكلفته")}</span>`;
      return `<div class="kpi"${color ? ` style="border-top-color:${color}"` : ""}><div class="l">${t.l}</div>
        <div class="v${t.u.length > 14 ? " long" : ""}">${t.v}<small>${t.u}</small></div><div class="d ${cls}">${txt}</div></div>`;
    }).join("");
  }

  // ---- shared chart builders (industry and company use the same ones) ----
  const T = { // tones
    ind: { color: IND.soft, deep: IND.c, line: IND.c, dk: IND.deep, soft: IND.soft },
  };
  // Amounts come in millions and print in the page's unit (F.amt).
  function revenue(id, e, t) {
    C.bars("#c-" + id, { years: e.Y, values: e.revenue, color: t.soft, deep: t.line, name: tr("Revenue", "الإيرادات"),
      label: F.amt, tip: money,
      strips: [{ name: tr("Growth", "النمو"), values: e.g, fmt: v => F.spct(v), color: v => tone(v) }] });
  }
  function margins(id, e, t) {
    C.lines("#c-" + id, { years: e.Y, fmt: F.pct, axisFmt: F.pct0, min: Math.min(0, ...e.nm.filter(v => v != null)),
      series: [{ name: tr("Gross", "الإجمالي"), color: t.soft, values: e.gm, width: 2.5 }, { name: "EBITDA", color: t.line, values: e.em, width: 2.5 },
        { name: tr("Net", "الصافي"), color: t.dk, values: e.nm, width: 2.5 }] });
  }
  function roic(id, e, t) {
    C.lines("#c-" + id, { years: e.Y, fmt: F.pct, axisFmt: S.fine_axis ? F.pct : F.pct0, min: Math.min(0, ...e.roic.filter(v => v != null)), band: e.wacc.some(v => v != null) ? [0, 1] : null, bandColor: t === T.ind ? undefined : t.soft,
      series: [{ name: T1.r, color: t.line, values: e.roic, width: 2.5 }, ...(e.wacc.some(v => v != null) ? [{ name: T1.c, color: "#6f878c", values: e.wacc, width: 2, dash: "5 4" }] : [])],
      extraTip: i => e.wacc[i] == null ? [] : [{ k: tr("Spread", "الفارق"), v: F.pts(e.roic[i] - e.wacc[i]) }] });
  }
  function capex(id, e, t) {
    C.bars("#c-" + id, { years: e.Y, values: e.capexp, color: t.soft, deep: t.line, name: capexCfg.title,
      label: F.amt, tip: money,
      strips: [{ name: tr("% of revenue", "% من الإيرادات"), values: e.capexpct, fmt: v => F.pct(v, 0), color: () => "var(--ink-2)" }] });
  }
  function fcf(id, e, t) {
    C.grouped("#c-" + id, { years: e.Y, fmt: v => money(v), labelLast: true, label: F.amt,
      series: [{ name: T1.fcf, color: t.soft, values: e.fcf }, { name: T1.dv, color: t.dk, values: e.divs }] });
    legend(id, [[t.soft, T1.fcf], [t.dk, T1.dv]]);
  }
  function op(id, e, t, o) {
    if (!o || !e[o.key] || e[o.key].every(v => v == null)) return false;
    const i0 = Math.max(0, e[o.key].findIndex(v => v != null));   // start at the first reported year
    const m = o.fmt === "bsar" || o.fmt === "mon";
    if (m) o = { ...o, scale: o.fmt === "mon" ? 1 : 1e-6 };
    C.bars("#c-" + id, { years: e.Y.slice(i0), values: e[o.key].slice(i0).map(v => v == null ? null : v * o.scale), color: t.soft, deep: t.line, name: o.title,
      label: v => m ? F.amt(v) : F.n(v, o.dp != null ? o.dp : v < 10 ? 1 : 0), tip: v => FMT[o.fmt](v / o.scale),
      strips: o.strip && e[o.strip.key] ? [{ name: o.strip.name, values: e[o.strip.key].slice(i0), fmt: v => FMT[o.strip.fmt](v), color: () => "var(--ink-2)" }] : [] });
    return true;
  }
  function mixChart(id, e, t, M = MIX) {
    const parts = M.parts;
    const ok = e.Y.map((_, i) => parts.every(([k]) => (M.optional || []).includes(k) || (e[k] && e[k][i] != null)));
    const yrs = e.Y.filter((_, i) => ok[i]);
    if (yrs.length < 2) return null;
    const tones = [t.dk, t.line, t.soft, "#c3ccce"];
    C.stack("#c-" + id, { years: yrs, percent: true,
      series: parts.map(([k, n], j) => ({ name: n, color: tones[j % 4], values: e[k].filter((_, i) => ok[i]) })),
      label: (v, s) => F.n(s * 100, 0), tip: (v, s) => M.optional && !v ? tr("not published", "غير منشور") : F.pct(s, 0) + " · " + money(v) });
    legend(id, parts.map(([k, n], j) => [tones[j % 4], n]));
    const i0 = ok.indexOf(true), sh = (k, i) => e[k][i] / parts.reduce((a, [kk]) => a + nz(e[kk][i]), 0);
    return { i0, i1: ok.lastIndexOf(true), sh };
  }
  function valuation(id, e, t) {
    C.bars("#c-" + id, { years: e.Y, values: e.ev_ebitda, color: t.soft, deep: t.line, name: tr("EV / EBITDA", "قيمة المنشأة / EBITDA"),
      label: v => F.x(v), tip: v => F.x(v),
      strips: [{ name: tr("P/E", "مكرر الربحية"), values: e.pe, fmt: v => v > 100 ? tr("n/m", "-") : F.n(v, 0) + "x", color: () => "var(--ink-2)" }] });
  }

  // ================= PART 1 =================
  kpis($("ind-kpis"), I);
  const gs = I.like.slice(1).filter(v => v != null);
  const gRaw = gs.slice(0, -1).reduce((a, b) => a + b, 0) / Math.max(1, gs.length - 1);
  const gAvg = Math.abs(gRaw) < 0.005 ? Math.abs(gRaw) : gRaw;   // never prints -0%
  const P1 = L - 1;
  const pace = I.g[L] > gAvg + 0.01 ? 1 : I.g[L] < gAvg - 0.01 ? -1 : 0;
  $("f-rev").innerHTML = tr(`Revenue has compounded <b>${F.pct(cagr(I.revenue.slice(Y1)))}</b> a year since ${Y[Y1]}${Y1 ? `, the first year ${nm} companies are in` : ""}. ` +
    `${Y[L]} growth of ${F.pct(I.g[L])} was ${["slower than", "in line with", "faster than"][pace + 1]} the ${gs.length === 2 ? `${F.pct(gAvg, 0)} of ${Y[P1]}` : `${F.pct(gAvg, 0)} average of the years before`}.`,
    `نمت الإيرادات بمعدل سنوي مركب قدره <b>${F.pct(cagr(I.revenue.slice(Y1)))}</b> منذ ${Y[Y1]}${Y1 ? "، أول عام يضم كل الشركات" : ""}. بلغ النمو ${F.pct(I.g[L])} في ${Y[L]}، وهو ${["أبطأ من", "قريب من", "أسرع من"][pace + 1]} ${gs.length === 2 ? `نمو ${Y[P1]} البالغ` : "متوسط الأعوام السابقة البالغ"} ${F.pct(gAvg, 0)}.`);
  if (gone(L).length) { const who = listOf(gone(L).map(c => c.name));
    $("f-rev").innerHTML = tr(`${who} ${gone(L).length === 1 ? "has" : "have"} no figures for ${Y[L]}, so the total is not comparable with ${Y[P1]}. The others changed by <b>${F.spct(I.g[L])}</b>.`,
      `لا تتوفر أرقام ${who} لعام ${Y[L]}، فلا يُقارن المجموع بعام ${Y[P1]}. وبلغ التغير لدى البقية <b>${F.spct(I.g[L])}</b>.`); }
  revenue("rev", I, T.ind);

  // The first year a measure exists: a company can publish revenue alone at first.
  const from = a => Math.max(0, a.findIndex(v => v != null)), emAt = from(I.em), roicAt = from(I.roic), debtAt = from(I.debtshare);
  const emD = I.em[L] - I.em[emAt];
  $("f-mrg").innerHTML = tr(`EBITDA margin is <b>${F.pct(I.em[L])}</b>, ` +
    (Math.abs(emD) < 0.005 ? `about where it was in ${Y[emAt]}.` : `${emD > 0 ? "up" : "down"} from ${F.pct(I.em[emAt])} in ${Y[emAt]}.`) +
    ` Net margin ${F.pct(I.nm[L])}.`,
    `يبلغ هامش EBITDA <b>${F.pct(I.em[L])}</b>، ${Math.abs(emD) < 0.005 ? `وهو قريب من مستواه في ${Y[emAt]}` : `${emD > 0 ? "ارتفاعاً" : "انخفاضاً"} من ${F.pct(I.em[emAt])} في ${Y[emAt]}`}. هامش صافي الربح ${F.pct(I.nm[L])}.`);
  margins("mrg", I, T.ind);

  // Normally 100 of revenue. "per100" names money that comes on top of it (a
  // subsidy booked as a negative cost) and the cost it pays for: both are then
  // shown in full, because against revenue alone that cost is over 100.
  const X100 = S.per100;
  const per100 = i => {
    const r = I.revenue[i] + (X100 ? I[X100.add][i] : 0), s = v => v / r * 100;
    const below = I.ebit[i] - I.np[i];
    return [
      ...(X100 ? [{ name: w(X100.cost.name), say: w(X100.cost.say), color: "#33474c", value: s(I[X100.cost.key][i]) },
        { name: w(X100.rest.name), say: w(X100.rest.say), color: "#4f666b", value: s(I.cor[i] + I[X100.add][i] - I[X100.cost.key][i]) }]
        : [{ name: tr("Cost of revenue", "تكلفة الإيرادات"), say: tr("cost of revenue", "تكلفة الإيرادات"), color: "#4f666b", value: s(I.cor[i]) }]),
      { name: tr("Operating costs", "مصروفات التشغيل"), say: tr("operating costs", "مصروفات التشغيل"), color: "#7d9499", value: s(I.gross[i] - I.ebitda[i]) },
      { name: tr("Depreciation and amortization", "الإهلاك والإطفاء"), say: tr("depreciation", "الإهلاك والإطفاء"), color: "#a8b9bc", value: s(I.ebitda[i] - I.ebit[i]) },
      { name: below < 0 ? tr("Net other income", "صافي الإيرادات الأخرى") : X100 ? w(X100.below) : tr("Finance, other items, zakat and tax", "التمويل وبنود أخرى والزكاة والضريبة"),
        say: tr("items below operating profit", "البنود التي تلي الربح التشغيلي"), color: "#d3dddf", value: s(below) },
      { name: tr("Net profit", "صافي الربح"), color: IND.c, value: s(I.np[i]) },
    ];
  };
  const a100 = per100(P), b100 = per100(L), K_NP = b100.length - 1, K_BELOW = K_NP - 1;
  const moved = b100.slice(0, K_NP).map((p, k) => p.value - a100[k].value);
  const mk = best(moved.map((m, k) => k === K_BELOW && b100[k].value < 0 ? 0 : Math.abs(m)));
  const lbl = b100[mk].say;
  const was = v => tr(v < 0 ? `a loss of ${CU.code} ${F.n(-v, 1)}` : `a profit of ${CU.code} ${F.n(v, 1)}`, v < 0 ? `خسارة قدرها ${F.n(-v, 1)} ${CU.ar}` : `ربح قدره ${F.n(v, 1)} ${CU.ar}`);
  const otherInc = b100[K_BELOW].value < 0;
  $("f-100").innerHTML = tr((b100[K_NP].value < 0 ? `Every ${CU.code} 100 of revenue ended as <b>${was(b100[K_NP].value)}</b>, against ${was(a100[K_NP].value)} in ${Y[P]}. `
      : `Net profit kept <b>${CU.code} ${F.n(b100[K_NP].value, 1)}</b> of every 100, against ${F.n(a100[K_NP].value, 1)} in ${Y[P]}. `) +
    `The biggest move was ${lbl}, ${moved[mk] > 0 ? "up" : "down"} from ${CU.code} ${F.n(a100[mk].value, 1)} to ${F.n(b100[mk].value, 1)}.` +
    (otherInc ? ` Other income added ${CU.code} ${F.n(-b100[K_BELOW].value, 1)} per 100 on top of operating profit.` : ""),
    (b100[K_NP].value < 0 ? `انتهت كل 100 ${CU.ar} من الإيرادات إلى <b>${was(b100[K_NP].value)}</b>، مقابل ${was(a100[K_NP].value)} في ${Y[P]}. `
      : `بقي من كل 100 ${CU.ar} <b>${F.n(b100[K_NP].value, 1)} ${CU.ar}</b> ربحاً صافياً، مقابل ${F.n(a100[K_NP].value, 1)} في ${Y[P]}. `) +
    `أكبر تغير كان في ${lbl}: من ${F.n(a100[mk].value, 1)} إلى ${F.n(b100[mk].value, 1)} ${CU.ar}.` +
    (otherInc ? ` أضافت الإيرادات الأخرى ${F.n(-b100[K_BELOW].value, 1)} ${CU.ar} لكل 100 ${CU.ar} فوق الربح التشغيلي.` : ""));
  const keep = k => !(a100[k].value <= 0 && b100[k].value <= 0);
  C.split("#c-100", { rows: [{ label: tr("FY ", "عام ") + Y[P], parts: a100.filter((_, k) => keep(k)) }, { label: tr("FY ", "عام ") + Y[L], parts: b100.filter((_, k) => keep(k)) }] });
  legend("100", b100.filter((_, k) => keep(k)).map(p => [p.color, p.name.replace("Depreciation and amortization", "D&amp;A").replace("Finance, other items, zakat and tax", "Finance, other, zakat").replace("التمويل وبنود أخرى والزكاة والضريبة", "التمويل والزكاة وأخرى")]));

  // An operating figure can end before the latest year, where a company stopped publishing it.
  const lastOf = a => a.reduce((r, v, i) => v != null ? i : r, -1);
  const disclose = (key, i) => TC.filter(c => E[c.key][key] && E[c.key][key][i] != null).length;
  indOps.slice(0, 2).forEach(({ o, j }) => {
    op("op" + j, I, T.ind, o);
    const v = I[o.key], i0 = v.findIndex(x => x != null), L = lastOf(v), k = disclose(o.key, L), val = FMT[o.fmt];
    let txt = i0 >= 0 && i0 < L ? tr(`From ${val(v[i0])} in ${Y[i0]} to <b>${val(v[L])}</b> in ${Y[L]}.`, `من ${val(v[i0])} في ${Y[i0]} إلى <b>${val(v[L])}</b> في ${Y[L]}.`)
      : tr(`<b>${val(v[L])}</b> in ${Y[L]}.`, `<b>${val(v[L])}</b> في ${Y[L]}.`);
    if (o.strip && I[o.strip.key] && I[o.strip.key][L] != null) {
      const sv = I[o.strip.key], s0 = sv.findIndex(x => x != null), st = x => stripTxt(o.strip.fmt, x);
      txt += ` ${stripName(o)}: ${st(sv[L])}` + (s0 >= 0 && s0 < L ? tr(`, against ${st(sv[s0])} in ${Y[s0]}.`, `، مقابل ${st(sv[s0])} في ${Y[s0]}.`) : ".");
    }
    if (k < TC.length) txt += tr(` Counts the ${k} of ${TC.length} companies that disclose it.`, ` يشمل ${k} من ${TC.length} شركات تفصح عنه.`);
    if (L < Y.length - 1) txt += tr(` There is no figure for ${Y[Y.length - 1]}${SOLO ? "" : ", because not every company published one"}.`, ` ولا يوجد رقم لعام ${Y[Y.length - 1]}${SOLO ? "" : "، لأن بعض الشركات لم تنشره"}.`);
    else if (i0 > 0 && !SOLO) txt += tr(` ${Y[i0]} is the first year ${nm} companies disclosed it.`, ` عام ${Y[i0]} هو أول عام أفصحت فيه ${allAr} عن هذا الرقم.`);
    $("f-op" + j).innerHTML = txt;
  });

  // Share of revenue from the first line of the mix, now and at the start.
  const mixTxt = (m, e, M = MIX) => {
    const [k0, n0] = M.parts[0], a = F.pct(m.sh(k0, m.i1), 0), b = F.pct(m.sh(k0, m.i0), 0), y = e.Y[m.i0], more = m.i0 < m.i1,
      late = m.i1 < e.Y.length - 1 ? e.Y[m.i1] : null;   // the split stopped being published
    return tr(`${n0} ${n0.endsWith("s") ? "are" : "is"} <b>${a}</b> of revenue${late ? ` in ${late}` : ""}${more ? `, against ${b} in ${y}` : ""}.`,
      `حصة ${n0} من الإيرادات <b>${a}</b>${late ? ` في ${late}` : ""}${more ? `، مقابل ${b} في ${y}` : ""}.`);
  };
  if (SOLO && $("c-mix")) {
    const m = mixChart("mix", I, T.ind);
    if (m) $("f-mix").innerHTML = mixTxt(m, I); else $("c-mix").closest(".card").remove();
  }

  const spread = I.roic.map((r, i) => r == null || I.wacc[i] == null ? null : r - I.wacc[i]);
  // How often the return beat its cost, in the years that have an estimate.
  const record = e => {
    const l = e.Y.length - 1;
    if (e.wacc[l] != null && Math.abs(e.roic[l] - e.wacc[l]) < 0.0005) return tr("The two are level.", "أي أنهما متساويان.");
    const n = e.Y.length, k = e.roic.map((r, i) => r != null && e.wacc[i] != null ? r > e.wacc[i] : null).filter(v => v != null);
    const up = k.filter(Boolean).length, y0 = e.Y[0], yw = e.Y[e.wacc.findIndex(v => v != null)];
    if (!k.length) return "";
    if (k.length === 1) return tr(`The cost of capital is estimated for ${yw} only.`, `تكلفة رأس المال مقدَّرة لعام ${yw} فقط.`);
    if (up === k.length) return tr(`Above its cost every year since ${k.length < n ? yw : y0}.`, `العائد أعلى من تكلفته في كل عام منذ ${k.length < n ? yw : y0}.`);
    if (!up) return tr(`Below its cost every year since ${k.length < n ? yw : y0}.`, `العائد أدنى من تكلفته في كل عام منذ ${k.length < n ? yw : y0}.`);
    return tr(`Above its cost in ${up} of ${k.length} years${k.length < n ? ` since ${yw}, the first with a cost of capital` : ""}.`,
      `العائد أعلى من تكلفته في ${up === 1 ? "عام واحد" : up} من ${ofYears(k.length)}${k.length < n ? ` منذ ${yw}، أول عام له تقدير للتكلفة` : ""}.`);
  };
  $("f-roic").innerHTML = I.wacc[L] == null
    ? tr(`ROIC is <b>${F.pct(I.roic[L])}</b>, against ${F.pct(I.roic[roicAt])} in ${Y[roicAt]}. There is no estimate of the cost of capital yet.`,
      `يبلغ العائد <b>${F.pct(I.roic[L])}</b>، مقابل ${F.pct(I.roic[roicAt])} في ${Y[roicAt]}. ولا يوجد تقدير لتكلفة رأس المال بعد.`)
    : tr(`ROIC is <b>${F.pct(I.roic[L])}</b> against the cost of capital of ${F.pct(I.wacc[L])}, a spread of ${F.pts(spread[L])}. `,
    `يبلغ العائد <b>${F.pct(I.roic[L])}</b> مقابل تكلفة رأس مال قدرها ${F.pct(I.wacc[L])}، بفارق ${F.pts(spread[L])}. `) + record(I);
  roic("roic", I, T.ind);

  const cxMax = Math.max(...I.capexpct.filter(v => v != null));
  const cxTop = I.capexpct[L] >= cxMax - 0.001, cxY = Y[I.capexpct.indexOf(cxMax)], cxM = F.pct(cxMax, cxMax < 0.1 ? 1 : 0);
  $("f-capex").innerHTML = tr(`<b>${money(I.capexp[L])}</b> in ${Y[L]}, ${F.pct(I.capexpct[L])} of revenue. ` + (cxTop ? `The highest share in the series.` : `The peak was ${cxM} in ${cxY}.`),
    `<b>${money(I.capexp[L])}</b> في ${Y[L]}، أي ${F.pct(I.capexpct[L])} من الإيرادات. ` + (cxTop ? `هذه أعلى نسبة في الفترة.` : `كانت الذروة ${cxM} في ${cxY}.`));
  capex("capex", I, T.ind);

  const fcfL = I.fcf[L], dvL = I.divs[L];
  const sum = a => a.reduce((x, y) => x + nz(y), 0);
  const timesAr = v => `${F.n(v, 1)} ${v >= 3 ? "أضعاف" : "ضعف"}`;
  $("f-fcf").innerHTML = fcfL <= 0
    ? tr(`Free cash flow was <b>${money(fcfL)}</b> in ${Y[L]}` + (dvL > 0 ? `, so the ${money(dvL)} paid in dividends was funded from elsewhere.` : `, and no dividend was paid.`),
      `بلغ التدفق النقدي الحر <b>${money(fcfL)}</b> في ${Y[L]}` + (dvL > 0 ? `، فمُوِّلت التوزيعات البالغة ${money(dvL)} من مصادر أخرى.` : `، ولم تُدفع أي توزيعات.`))
    : tr(`Dividends paid of <b>${money(dvL)}</b> were ${dvL > fcfL ? F.n(dvL / fcfL, 1) + " times" : F.pct(dvL / fcfL, 0) + " of"} free cash flow in ${Y[L]}.` +
      ` Over ${num(N)} years, ${money(sum(I.fcf))} of free cash flow and ${money(sum(I.divs))} paid out.`,
      `بلغت التوزيعات المدفوعة <b>${money(dvL)}</b>، أي ${dvL > fcfL ? timesAr(dvL / fcfL) : F.pct(dvL / fcfL, 0) + " من"} التدفق النقدي الحر في ${Y[L]}.` +
      ` منذ ${Y[0]}: ${money(sum(I.fcf))} من التدفق النقدي الحر، و${money(sum(I.divs))} توزيعات مدفوعة.`);
  fcf("fcf", I, T.ind);

  $("f-cap").innerHTML = tr(`Debt is <b>${F.pct(I.debtshare[L], 0)}</b> of book capital, against ${F.pct(I.debtshare[debtAt], 0)} in ${Y[debtAt]}. ` +
    (I.int_cover[L] != null ? `Interest is covered ${F.n(I.int_cover[L], 1)} times.` : ""),
    `يشكل الدين <b>${F.pct(I.debtshare[L], 0)}</b> من رأس المال الدفتري، مقابل ${F.pct(I.debtshare[debtAt], 0)} في ${Y[debtAt]}. ` +
    (I.int_cover[L] != null ? `تغطية الفوائد: ${F.n(I.int_cover[L], 1)} مرة.` : ""));
  const dbt = tr("Interest-bearing debt", "الديون"), eqy = tr("Book equity", "حقوق الملكية الدفترية");
  C.stack("#c-cap", { years: Y, totalLabel: F.amt,
    series: [{ name: dbt, color: IND.deep, values: I.debt }, { name: eqy, color: IND.soft, values: I.equity }],
    label: (v, s) => F.pct(s, 0), tip: (v, s) => money(v) + (s < 1 ? ` (${F.pct(s, 0)})` : "") });
  legend("cap", [[IND.deep, dbt], [IND.soft, eqy]]);

  // Years that do not end in December: "the 2025 close" would name the wrong day.
  const close = tr(S.totals ? `at the end of FY${Y[L]}` : `at the ${Y[L]} close`, S.totals ? `في نهاية السنة المالية ${Y[L]}` : `عند إغلاق ${Y[L]}`);
  if (hasVal) {
    const v0 = I.ev_ebitda.findIndex(v => v != null);
    $("f-val").innerHTML = tr(`<b>${F.x(I.ev_ebitda[L])}</b> EBITDA${I.pe[L] == null ? "" : ` and ${F.x(I.pe[L])} earnings`} ${close}` +
      (v0 < L ? `, against ${F.x(I.ev_ebitda[v0])} EBITDA in ${Y[v0]}${TC.some(c => c.listedYear >= Y[0]) ? `, the first year ${nm} were listed` : ""}.` : "."),
      `<b>${F.x(I.ev_ebitda[L])}</b> من EBITDA${I.pe[L] == null ? "" : ` و${F.x(I.pe[L])} من الأرباح`} ${close}` +
      (v0 < L ? `، مقابل ${F.x(I.ev_ebitda[v0])} من EBITDA في ${Y[v0]}${v0 > 0 ? `، أول عام كانت فيه ${allAr} ${TC.length === 2 ? "مدرجتين" : "مدرجة"}` : ""}.` : "."));
    valuation("val", I, T.ind);
  }

  const TONE = { dark: IND.deep, mid: IND.c, soft: IND.soft, gray: "#6f878c" };
  (S.extra || []).forEach(x => {
    const id = "#c-" + x.id, series = (x.series || []).map(([k, name, t]) => ({ name: w(name), color: TONE[t], values: I[k], width: 2.5 }));
    if (x.kind === "stack") C.stack(id, { years: Y, series, label: v => F.n(v), totalLabel: v => F.n(v), tip: v => money(v) });
    else if (x.kind === "lines") C.lines(id, { years: Y, series, min: Math.min(0, ...series.flatMap(s => s.values).filter(v => v != null)), fmt: FMT[x.fmt], axisFmt: x.axis === "pct" ? F.pct0 : v => F.n(v, x.axis || 0) });
    else C.bars(id, { years: Y, values: I[x.key], color: IND.soft, deep: IND.c, name: w(x.name), label: FMT[x.fmt], tip: FMT[x.tip],
      strips: x.strips.map(([k, name, f]) => ({ name: w(name), values: I[k], fmt: FMT[f || x.fmt], color: () => "var(--ink-2)" })) });
    if (x.kind !== "bars") legend(x.id, series.map(s => [s.color, s.name]));
  });
  // Sentences the sector writes itself, where the shared one would mislead.
  Object.entries(S.finds || {}).forEach(([id, t]) => { $("f-" + id).innerHTML = quote(t); });

  // what to know first
  const notes = [];
  if (S.dropped.length && !SOLO && !Object.keys(JOINED).length) notes.push(tr(`Industry figures start in ${Y[0]}, the first year ${nm} companies report, so a company joining the cohort never shows up as growth.` +
      (S.history ? ` Longer company histories are in Part 3.` : ""),
    `تبدأ أرقام القطاع في ${Y[0]}، أول عام تتوفر فيه أرقام ${CO.length === 2 ? "الشركتين" : allAr}، حتى لا يظهر انضمام شركة جديدة كأنه نمو.` + (S.history ? ` التاريخ الأطول لكل شركة موجود في القسم 3.` : "")));
  // Who joined when, and what growth would have been without them.
  [...new Set(Object.values(JOINED))].sort().forEach(y => {
    const who = listOf(TC.filter(c => JOINED[c.key] === y).map(c => c.name)), i = Y.indexOf(y), one = TC.filter(c => JOINED[c.key] === y).length === 1;
    notes.push(tr(`${who} ${one ? "has" : "have"} no figures before FY${y}, so the total rose ${F.pct(I.jump[i])} that year. The growth shown for FY${y}, ${F.pct(I.like[i])}, leaves ${one ? "it" : "them"} out.`,
      `لا تتوفر أرقام ${who} قبل ${y}، ولذلك ارتفع المجموع ${F.pct(I.jump[i])} في ذلك العام. أما النمو المعروض لعام ${y}، وهو ${F.pct(I.like[i])}، فمن دون ${one ? "هذه الشركة" : "هذه الشركات"}.`));
  });
  (S.know || []).forEach(t => notes.push(w(t)));
  const late = TC.filter(c => c.listedYear > Y[0]);
  if (SOLO && late.length) notes.push(tr(`${CO[0].name} listed in ${CO[0].listed}, so there is no market value or price multiple before ${CO[0].listedYear}.`,
    `أُدرجت ${CO[0].name} في ${CO[0].listed}، لذلك لا توجد قيمة سوقية ولا مكررات قبل ${CO[0].listedYear}.`));
  else if (late.length) {
    const byYear = [...new Set(late.map(c => c.listedCal))].sort().map(y => `${listOf(late.filter(c => c.listedCal === y).map(c => c.name))} ${tr("in", "في")} ${y}`);
    notes.push(tr(`Not every company has been listed since ${Y[0]}: ${listOf(byYear)}. Valuation figures start from each listing.`,
      `لم تكن كل الشركات مدرجة منذ ${Y[0]}. أُدرجت ${byYear.join("، و")}. تبدأ أرقام التقييم من إدراج كل شركة.`));
  }
  const disc = [P, L].filter(i => I.np_total[i] != null && Math.abs(I.np_total[i] - I.np[i]) > Math.abs(I.np[i]) * 0.02);
  if (disc.length) notes.push(tr(`Net profit is from continuing operations; reported profit in FY${Y[disc[0]]} differs by ${money(I.np_total[disc[0]] - I.np[disc[0]])}.`,
    `صافي الربح هنا من العمليات المستمرة. يختلف الربح المعلن لعام ${Y[disc[0]]} عنه بمقدار ${money(I.np_total[disc[0]] - I.np[disc[0]])}.`));
  const w1 = I.wacc.findIndex(v => v != null);
  if (w1 > 0) notes.push(tr(S.wacc_all_listed ? `The industry's cost of capital and valuation are shown ${w1 === L ? `for ${Y[w1]} only` : `from ${Y[w1]}`}, the first year ${nm} companies were listed.` : `The cost of capital is estimated from ${Y[w1]} only: before that, ${SOLO ? "it was not listed" : "most of the sector was not listed"}, so there is no share price to base it on.`,
    S.wacc_all_listed ? `تظهر تكلفة رأس مال القطاع وتقييمه ${w1 === L ? `لعام ${Y[w1]} فقط` : `منذ ${Y[w1]}`}، أول عام كانت فيه ${allAr} ${CO.length === 2 ? "مدرجتين" : "مدرجة"}.` : `تكلفة رأس المال مقدَّرة منذ ${Y[w1]} فقط: قبل ذلك ${SOLO ? "لم تكن الشركة مدرجة" : "لم يكن معظم القطاع مدرجاً"}، فلا يوجد سعر سهم يُبنى عليه التقدير.`));
  const young = TC.filter(c => E[c.key].early.some(Boolean));
  if (young.length) notes.push(tr(listOf(young.map(c => `${c.name}'s margins start in ${Y[E[c.key].early.lastIndexOf(true) + 1]}`)) +
    `: before that its revenue was under a tenth of today's, too small for a margin to mean anything.`,
    young.map(c => `تبدأ هوامش ${c.name} في ${Y[E[c.key].early.lastIndexOf(true) + 1]}`).join("، و") + `، لأن إيراداتها قبل ذلك كانت أقل من عُشر مستواها اليوم، فلا معنى لحساب الهامش عليها.`));
  if (ownCapex) notes.push(tr(`Vehicles are bought through operating cash flow, so free cash flow is already after the fleet purchases shown under capital.`,
    `تُشترى المركبات ضمن التدفق النقدي التشغيلي، لذلك يأتي التدفق النقدي الحر بعد خصم مشتريات الأسطول المعروضة في قسم رأس المال.`));
  const lead0 = tr(["", "One thing", "Two things", "Three things", "Four things", "Five things", "Six things", "Seven things", "Eight things", "Nine things", "Ten things", "Eleven things", "Twelve things"][notes.length] + " to know first.",
    ["", "أمر واحد ينبغي معرفته أولاً.", "أمران ينبغي معرفتهما أولاً.", "ثلاثة أمور ينبغي معرفتها أولاً.", "أربعة أمور ينبغي معرفتها أولاً.", "خمسة أمور ينبغي معرفتها أولاً.", "ستة أمور ينبغي معرفتها أولاً.", "سبعة أمور ينبغي معرفتها أولاً.", "ثمانية أمور ينبغي معرفتها أولاً.", "تسعة أمور ينبغي معرفتها أولاً.", "عشرة أمور ينبغي معرفتها أولاً.", "أحد عشر أمراً ينبغي معرفتها أولاً.", "اثنا عشر أمراً ينبغي معرفتها أولاً."][notes.length]);
  $("know").innerHTML = `<b>${lead0}</b> ${notes.join(" ")}`;
  if (!notes.length) $("know").remove();

  const good = [], bad = [];
  const held = I.g[L] >= gAvg - 0.01;
  (held ? good : bad).push([held ? tr("Growth held up", "النمو حافظ على وتيرته") : tr("Growth slowed", "النمو تباطأ"),
    tr(`Revenue grew ${F.pct(I.g[L])} in ${Y[L]}, against ${gs.length === 2 ? `${F.pct(gAvg, 0)} the year before` : `an average of ${F.pct(gAvg, 0)} before it`}.`, `نمت الإيرادات ${F.pct(I.g[L])} في ${Y[L]}، مقابل ${gs.length === 2 ? `${F.pct(gAvg, 0)} في العام السابق` : `متوسط قدره ${F.pct(gAvg, 0)} قبله`}.`)]);
  // A gap that prints as 0.0 is neither above nor below.
  if (spread[L] == null) { /* nothing to compare the return with */ }
  else if (Math.abs(spread[L]) < 0.0005) good.push([tr("Covers its cost", "العائد يغطي التكلفة"), tr(`ROIC and the cost of capital are both ${F.pct(I.roic[L])}.`, `العائد وتكلفة رأس المال كلاهما ${F.pct(I.roic[L])}.`)]);
  else (spread[L] > 0 ? good : bad).push(spread[L] > 0
    ? [tr("Earns above its cost", "عائد أعلى من التكلفة"), tr(`ROIC of ${F.pct(I.roic[L])} beats the cost of capital of ${F.pct(I.wacc[L])} by ${F.n(spread[L] * 100)} points.`, `يتجاوز العائد البالغ ${F.pct(I.roic[L])} تكلفة رأس المال البالغة ${F.pct(I.wacc[L])} بمقدار ${F.n(spread[L] * 100)} نقطة.`)]
    : [tr("Earns below its cost", "عائد أدنى من التكلفة"), tr(`ROIC of ${F.pct(I.roic[L])} falls short of the cost of capital of ${F.pct(I.wacc[L])}.`, `العائد البالغ ${F.pct(I.roic[L])} أدنى من تكلفة رأس المال البالغة ${F.pct(I.wacc[L])}.`)]);
  if (spread[0] != null && spread[L] != null && Math.abs(spread[L] - spread[0]) > 0.01) {
    const up = spread[L] > spread[0];
    (up ? good : bad).push([spread[0] < 0 && spread[L] < 0 ? (up ? tr("Closer to covering its cost", "أقرب إلى تغطية التكلفة") : tr("Further below its cost", "ابتعد أكثر عن تغطية التكلفة"))
      : up ? tr("The spread widened", "الفارق اتسع") : tr("The spread narrowed", "الفارق ضاق"),
      tr(`ROIC less WACC went from ${F.pts(spread[0])} in ${Y[0]} to ${F.pts(spread[L])}.`, `انتقل الفارق بين العائد والتكلفة من ${F.pts(spread[0])} في ${Y[0]} إلى ${F.pts(spread[L])}.`)]);
  }
  if (Math.abs(emD) > 0.01)
    (emD > 0 ? good : bad).push([emD > 0 ? tr("Margins widened", "الهوامش اتسعت") : tr("Margins thinned", "الهوامش انخفضت"),
      tr(`EBITDA margin ${emD > 0 ? "rose" : "fell"} from ${F.pct(I.em[emAt])} to ${F.pct(I.em[L])}.`, `${emD > 0 ? "ارتفع" : "انخفض"} هامش EBITDA من ${F.pct(I.em[emAt])} إلى ${F.pct(I.em[L])}.`)]);
  if (S.finds && S.finds.fcf) { /* the sector says beside the chart why its cash flow does not read as usual */ }
  else if (fcfL <= 0) bad.push([tr("No free cash after investment", "لا نقد حر بعد الاستثمار"), tr(`Free cash flow was ${money(fcfL)} in ${Y[L]}.`, `بلغ التدفق النقدي الحر ${money(fcfL)} في ${Y[L]}.`)]);
  else if (dvL > fcfL) bad.push([tr("Payouts outran cash", "التوزيعات تجاوزت النقد"), tr(`Dividends paid were ${F.n(dvL / fcfL, 1)} times free cash flow.`, `بلغت التوزيعات المدفوعة ${timesAr(dvL / fcfL)} التدفق النقدي الحر.`)]);
  else if (dvL > 0) good.push([tr("Dividends are covered", "النقد يغطي التوزيعات"), tr(`Dividends took ${F.pct(dvL / fcfL, 0)} of free cash flow.`, `استهلكت التوزيعات ${F.pct(dvL / fcfL, 0)} من التدفق النقدي الحر.`)]);
  if (I.debtshare[L] - I.debtshare[debtAt] > 0.1) bad.push([tr("Leaning on debt", "اعتماد أكبر على الدين"), tr(`Debt rose from ${F.pct(I.debtshare[debtAt], 0)} to ${F.pct(I.debtshare[L], 0)} of book capital.`, `ارتفع الدين من ${F.pct(I.debtshare[debtAt], 0)} إلى ${F.pct(I.debtshare[L], 0)} من رأس المال الدفتري.`)]);
  else if (I.debtshare[L] < 0.35) good.push([tr("Light balance sheet", "ميزانية خفيفة الدين"), tr(`Debt is ${F.pct(I.debtshare[L], 0)} of book capital.`, `يشكل الدين ${F.pct(I.debtshare[L], 0)} من رأس المال الدفتري.`)]);
  $("takes").innerHTML = [...good.slice(0, 3).map(t => ["good", ...t]), ...bad.slice(0, 3).map(t => ["bad", ...t])]
    .map(([k, h, p]) => `<div class="take ${k === "bad" ? "bad" : ""}"><h4>${h}</h4><p>${p}</p></div>`).join("");

  if (SOLO) { window.Parts.start(); return; }

  // ================= PART 2 =================
  const boardDef = [
    { h: tr("Revenue", "الإيرادات، " + CU.in_ar), k: "revenue", f: v => tr(CU.code + " ", "") + F.sar(v) },
    { h: tr("EBITDA margin", "هامش EBITDA"), k: "em", f: F.pct },
    { h: tr("Net margin", "هامش صافي الربح"), k: "nm", f: F.pct },
    { h: tr("ROIC", "العائد على رأس المال"), k: "roic", f: F.pct },
    { h: tr("Free cash flow", "التدفق النقدي الحر، " + CU.in_ar), k: "fcf", f: v => tr(CU.code + " ", "") + F.sar(v) },
    { h: tr("EV / EBITDA", "قيمة المنشأة / EBITDA"), k: "ev_ebitda", f: F.x },
    ...(S.board || []).map(b => ({ h: w(b.h), k: b.key, f: FMT[b.fmt] })),
  ].slice(0, 8);
  const MORE = [tr(`Show all ${CO.length}`, `عرض كل الشركات (${CO.length})`), tr(`Show top ${TOP}`, `عرض أعلى ${TOP} فقط`)];
  $("board").innerHTML = boardDef.map(b => {
    const vals = last(b.k), mx = Math.max(...vals.map(v => Math.abs(v || 0))) || 1;
    // Many companies: ranked, with the ones past the top five behind a button.
    const order = CO.map((c, i) => i);
    if (BIG) order.sort((p, q) => (vals[q] == null ? -Infinity : vals[q]) - (vals[p] == null ? -Infinity : vals[p]) || p - q);
    return `<div class="mini"><h4>${b.h}</h4>` + order.map((i, n) => [CO[i], i, n]).map(([c, i, n]) =>
      `<div class="row${BIG && n >= TOP ? " rest" : ""}"${BIG && n >= TOP ? " hidden" : ""}><span class="nm">${c.name}</span><span class="bar"><i style="width:${vals[i] == null ? 0 : Math.max(2, Math.abs(vals[i]) / mx * 100)}%;background:${vals[i] < 0 ? "var(--neg)" : c.c}"></i></span><b>${vals[i] == null ? tr("n/a", "غير متاح") : b.f(vals[i])}</b></div>`).join("") + (BIG ? `<button type="button" class="more" aria-expanded="false">${MORE[0]}</button>` : "") + `</div>`;
  }).join("");
  // Cards on the same row open and close together, so none is left half empty.
  if (BIG) $("board").addEventListener("click", ev => {
    const b = ev.target.closest(".more");
    if (!b) return;
    const open = b.getAttribute("aria-expanded") !== "true", top = b.closest(".mini").offsetTop;
    [...$("board").children].filter(m => m.offsetTop === top).forEach(m => {
      m.querySelectorAll(".rest").forEach(r => { r.hidden = !open; });
      const x = m.querySelector(".more");
      x.setAttribute("aria-expanded", open); x.textContent = MORE[+open];
    });
  });

  // Five or more companies: the latest year ranked, with a pointer at the first.
  const RK = (id, key, fmt, get, of = CO) => {
    C.rank("#c-" + id, { fmt, year: Y[L], items: of.map(c => { const a = get ? get(c) : E[c.key][key], i0 = a.findIndex(v => v != null);
      return { name: c.name, color: c.c, v: a[L], was: i0 >= 0 && i0 < L ? a[i0] : null, wasYear: Y[i0] }; }) });
    legend(id, [[CO[0].c, String(Y[L])], ["var(--ink-2)", tr("First year shown", "أول عام معروض"), "tri"]]);
  };
  const shares = TC.map(c => E[c.key].revenue.map((v, i) => v == null ? null : v / I.revenue[i]));
  const gain = shares.map(s => s[0] == null ? null : s[L] - s[0]);
  const lead = best(shares.map(s => s[L])), gk = best(gain), gainers = shares.filter(s => s[0] == null || s[L] - s[0] > 0.001).length;
  $("f-share").innerHTML = tr(`${TC[lead].name} takes <b>${F.pct(shares[lead][L], 0)}</b> of revenue. ` +
    (gain[gk] > 0.001 ? `${TC[gk].name} ${gainers === 1 ? "is the only one to gain" : "gained most"} since ${Y[0]}, ${F.pts(gain[gk])}.` : `Shares have barely moved since ${Y[0]}.`),
    `تستحوذ ${TC[lead].name} على <b>${F.pct(shares[lead][L], 0)}</b> من الإيرادات. ` +
    (gain[gk] > 0.001 ? `${TC[gk].name} هي ${gainers === 1 ? "الوحيدة التي زادت حصتها" : "صاحبة أكبر زيادة في الحصة"} منذ ${Y[0]}، بمقدار ${F.pts(gain[gk])}.` : `لم تتغير الحصص كثيراً منذ ${Y[0]}.`));
  if (MANY) RK("share", null, F.pct, c => shares[TC.indexOf(c)], TC); else C.stack("#c-share", { years: Y, percent: true, height: 260, series: TC.map(c => ({ name: c.name, color: c.c, values: E[c.key].revenue })),
    tip: (v, s) => F.pct(s) + " · " + money(v) });

  const rL = last("roic"), rTop = best(rL), rBot = best(rL, -1);
  const r0 = CO.map(c => E[c.key].roic.findIndex(v => v != null));
  const rChg = CO.map((c, i) => E[c.key].roic[L] - E[c.key].roic[r0[i]]), rMv = best(rChg.map(Math.abs));
  $("f-roicco").innerHTML = tr(`${CO[rTop].name} earns the most, <b>${F.pct(rL[rTop])}</b>; ${CO[rBot].name} the least, ${F.pct(rL[rBot])}. ` +
    `${CO[rMv].name} moved most since ${Y[r0[rMv]]}, from ${F.pct(E[CO[rMv].key].roic[r0[rMv]])}.`,
    `أعلى عائد لدى ${CO[rTop].name} عند <b>${F.pct(rL[rTop])}</b>، والأدنى لدى ${CO[rBot].name} عند ${F.pct(rL[rBot])}. ` +
    `أكبر تغير منذ ${Y[r0[rMv]]} كان لدى ${CO[rMv].name}، من ${F.pct(E[CO[rMv].key].roic[r0[rMv]])} إلى ${F.pct(rL[rMv])}.`);
  if (MANY) RK("roicco", "roic", F.pct); else C.lines("#c-roicco", { years: Y, fmt: F.pct, axisFmt: F.pct0, min: Math.min(0, ...CO.flatMap(c => E[c.key].roic).filter(v => v != null)),
    series: [...CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].roic })), { name: T1.ind, color: "#6f878c", values: I.roic, dash: "5 4", width: 1.75 }] });

  const items = CO.filter(c => E[c.key].revenue[L] != null).map(c => ({ name: c.name, color: c.c, a: E[c.key].roic[L], b: E[c.key].wacc[L] }));   // a company with no sales has no return to compare
  // A company too recently listed for a beta has no cost of capital to clear.
  const est = items.filter(it => it.b != null), noB = items.filter(it => it.b == null);
  const ab = est.filter(it => it.a >= it.b), be = est.filter(it => it.a < it.b);
  const wide1 = est.length ? est[best(est.map(i => i.a - i.b))] : null;
  $("f-db").innerHTML = tr((!be.length ? `${noB.length ? listOf(est.map(i => i.name)) : `All ${num(items.length)}`} earn above their cost of capital. ${wide1.name} has the widest spread, <b>${F.pts(wide1.a - wide1.b)}</b>.`
    : !ab.length ? `${est.length === 2 ? "Neither company" : `None of the ${num(est.length)}`} earns its cost of capital.`
    : `${listOf(ab.map(i => i.name))} earn${ab.length === 1 ? "s" : ""} above ${ab.length === 1 ? "its" : "their"} cost of capital; <b>${listOf(be.map(i => i.name))}</b> ${be.length === 1 ? "does" : "do"} not.`) +
    (noB.length ? ` ${listOf(noB.map(i => i.name))} ${noB.length === 1 ? "has" : "have"} not been listed long enough to estimate one.` : ""),
    (!be.length ? `تحقق ${noB.length ? listOf(est.map(i => i.name)) : allAr} عائداً أعلى من تكلفة رأس المال. الفارق الأوسع لدى ${wide1.name}: <b>${F.pts(wide1.a - wide1.b)}</b>.`
    : !ab.length ? `لا تغطي أي شركة تكلفة رأس مالها.`
    : `تحقق ${listOf(ab.map(i => i.name))} عائداً أعلى من تكلفة رأس المال. العائد أدنى من التكلفة لدى <b>${listOf(be.map(i => i.name))}</b>.`) +
    (noB.length ? ` لم يمضِ على إدراج ${listOf(noB.map(i => i.name))} وقت كافٍ لتقدير التكلفة.` : ""));
  C.dumbbell("#c-db", { items, aName: T1.r, bName: T1.c });
  legend("db", [["var(--ink-3)", T1.r], ["var(--ink-2)", T1.c]]);

  const emL = last("em"), eTop = best(emL), eBot = best(emL, -1);
  $("f-ebm").innerHTML = tr(`${CO[eTop].name} has the highest margin at <b>${F.pct(emL[eTop])}</b>, ${CO[eBot].name} the lowest at ${F.pct(emL[eBot])}.`,
    `أعلى هامش لدى ${CO[eTop].name} عند <b>${F.pct(emL[eTop])}</b>، والأدنى لدى ${CO[eBot].name} عند ${F.pct(emL[eBot])}.`);
  if (MANY) RK("ebm", "em", F.pct); else C.lines("#c-ebm", { years: Y, fmt: F.pct, axisFmt: F.pct0, series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].em })) });

  const cxL = last("capexpct"), cTop = best(cxL), cBot = best(cxL, -1);
  $("f-cxi").innerHTML = tr(`${CO[cTop].name} spent the most against revenue in ${Y[L]}, <b>${F.pct(cxL[cTop])}</b>; ${CO[cBot].name} the least, ${F.pct(cxL[cBot])}.`,
    `أعلى إنفاق نسبةً إلى الإيرادات في ${Y[L]} لدى ${CO[cTop].name} عند <b>${F.pct(cxL[cTop])}</b>، والأدنى لدى ${CO[cBot].name} عند ${F.pct(cxL[cBot])}.`);
  if (MANY) RK("cxi", "capexpct", F.pct); else C.lines("#c-cxi", { years: Y, fmt: F.pct, axisFmt: F.pct0, min: 0, series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].capexpct })) });

  if (LINE) {
    const k = LINE.key, f = FMT[LINE.fmt], vL = last(k), t = best(vL), b = best(vL, -1), none = CO.filter((c, i) => vL[i] == null).map(c => c.name);
    $("f-cl").innerHTML = t < 0 ? "" : tr(`${CO[t].name} is highest at <b>${f(vL[t])}</b>, ${CO[b].name} lowest at ${f(vL[b])}.` +
      (none.length ? ` ${listOf(none)} ${none.length > 1 ? "do" : "does"} not disclose it.` : ""),
      `الأعلى ${CO[t].name} عند <b>${f(vL[t])}</b>، والأدنى ${CO[b].name} عند ${f(vL[b])}.` + (none.length ? ` لا تفصح ${listOf(none)} عن هذا الرقم.` : ""));
    // A dot marks each year for a company with a single year to show.
    if (MANY) RK("cl", k, f); else C.lines("#c-cl", { years: Y, fmt: f, axisFmt: LINE.fmt.startsWith("pct") ? F.pct0 : LINE.fmt === "n0" ? F.int : LINE.fmt === "msar" ? v => F.n(v / 1e6, 0) + tr("M", "") : v => F.n(v / 1000, 0) + tr("k", ""), min: 0,
      series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key][k] || [] })) });
  }

  const evL = last("ev_ebitda"), vT = best(evL), vB = best(evL, -1);
  const priced = evL.filter(v => v != null).length;
  $("f-evco").innerHTML = priced === 1 && CO.length > 2 ? tr(`Only ${CO[vT].name} has a multiple, <b>${F.x(evL[vT])}</b> EBITDA.`,
    `${CO[vT].name} وحدها لها مكرر، عند <b>${F.x(evL[vT])}</b> من EBITDA.`) : priced === 1 && CO.length === 2 ? tr(`${CO[vT].name} trades at <b>${F.x(evL[vT])}</b> EBITDA. ${CO[1 - vT].name}'s EBITDA is negative, so it has no multiple.`,
    `تُقيَّم ${CO[vT].name} عند <b>${F.x(evL[vT])}</b> من EBITDA. أما ${CO[1 - vT].name} فقيمة EBITDA لديها سالبة، فلا مكرر لها.`) : tr(`${CO[vT].name} trades at the highest multiple, <b>${F.x(evL[vT])}</b> EBITDA; ${CO[vB].name} the lowest, ${F.x(evL[vB])}.`,
    `أعلى مكرر لدى ${CO[vT].name} عند <b>${F.x(evL[vT])}</b> من EBITDA، والأدنى لدى ${CO[vB].name} عند ${F.x(evL[vB])}.`);
  if (MANY) RK("evco", "ev_ebitda", F.x); else C.lines("#c-evco", { years: Y, fmt: F.x, axisFmt: v => F.n(v, v % 1 ? 1 : 0) + "x", min: 0, series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].ev_ebitda })) });

  const pays = CO.map(c => ({ c, f: E[c.key].fcf[L], d: E[c.key].divs[L] }));
  const negF = pays.filter(p => p.f <= 0 && p.d > 0), over = pays.filter(p => p.f > 0 && p.d > p.f), none = pays.filter(p => !p.d);
  const parts = [];
  const cov = pays.filter(p => p.f > 0 && p.d > 0 && p.d <= p.f);
  if (AR) {
    if (negF.length) parts.push(`دفعت ${listOf(negF.map(p => p.c.name))} توزيعات رغم أن ${CO.length === 2 && negF.length === 2 ? "تدفقهما" : "تدفقها"} النقدي الحر سالب`);
    if (over.length) parts.push(`دفعت ${listOf(over.map(p => p.c.name))} توزيعات تفوق تدفقها النقدي الحر`);
    if (none.length) parts.push(`لم تدفع ${listOf(none.map(p => p.c.name))} أي توزيعات`);
    if (cov.length) parts.push(`نسبة التوزيعات من التدفق النقدي الحر: ${cov.map(p => `${p.c.name} ${F.pct(p.d / p.f, 0)}`).join("، ")}`);
  } else {
    if (negF.length) parts.push(`${listOf(negF.map(p => p.c.name))} paid dividends with negative free cash flow`);
    if (over.length) parts.push(`${listOf(over.map(p => p.c.name))} paid out more than ${over.length > 1 ? "they" : "it"} generated`);
    if (none.length) parts.push(`${listOf(none.map(p => p.c.name))} paid nothing`);
    if (cov.length) parts.push(`${listOf(cov.map((p, i) => `${p.c.name}${i ? "" : " paid"} ${F.pct(p.d / p.f, 0)}`))} of free cash flow`);
  }
  $("f-cash").innerHTML = parts.length ? parts.join(tr("; ", ". ")) + "." : "";
  if (MANY) C.rank("#c-cash", { pair: true, fmt: F.amt, tip: money, colors: ["#a9bcc0", "#33484c"], names: [T1.fcf, T1.dv], items: pays.map(p => ({ name: p.c.name, v: p.f, v2: p.d })) });
  else C.grouped("#c-cash", { years: CO.map(c => c.name), fmt: money, labelAll: true, label: F.amt, height: 230,
    series: [{ name: T1.fcf, color: "#a9bcc0", values: pays.map(p => p.f) }, { name: T1.dv, color: "#33484c", values: pays.map(p => p.d) }],
    extraTip: i => pays[i].f > 0 ? [{ k: tr("Paid out", "المدفوع"), v: F.pct(pays[i].d / pays[i].f, 0) + tr(" of FCF", " من التدفق الحر") }] : [] });
  legend("cash", [["#a9bcc0", T1.fcf], ["#33484c", T1.dv]]);

  // ================= PART 3 =================
  const tabs = $("cotabs"), body = $("cobody");
  tabs.innerHTML = CO.map(c => `<button class="cotab" role="tab" data-k="${c.key}" style="--c:${c.c}"><span class="dot" style="background:${c.c}"></span>${c.name}</button>`).join("");

  const store = $("says");
  function company(key) {
    says.filter(n => n.dataset.co).forEach(n => store.appendChild(n));
    const c = CO.find(x => x.key === key), e = H[key], t = { soft: c.soft, line: c.c, dk: c.deep };
    const vs = SCH ? tr("the two school companies together", "شركتي المدارس معاً") : null;   // what the total is called, where it is not the whole industry
    const Y = e.Y, L = Y.length - 1, IL = I.revenue.length - 1;      // this company's own years
    $("company").style.setProperty("--c", c.c);
    const M = mixOf(key), hasMix = M && M.parts.every(([k]) => e[k] && e[k].some(v => v != null));
    const cards = [
      card("crev", ...T1.rev),
      card("cmrg", T1.mrg, T1.ofRev),
      card("croic", ...T1.roic),
      ...(hasMix ? [card("cmix", M.title, T1.ofRev)] : []),
      ...ops.map((o, j) => e[o.key] && e[o.key].filter(v => v != null).length >= (o.least || 1) ? card("cop" + j, o.title, o.unit) : "").filter(Boolean),
      card("cfcf", tr("Free cash flow and dividends", "التدفق النقدي الحر والتوزيعات"), T1.bnOnly),
      card("ccx", capexCfg.title, capexCfg.unit),
      card("cval", tr("Valuation", "التقييم"), c.listedYear < Y[0] ? tr("EV / EBITDA at year end. Line under the years is P/E.", "قيمة المنشأة إلى EBITDA في نهاية العام. السطر أسفل الأعوام هو مكرر الربحية.")
        : tr(`EV / EBITDA at year end, from listing in ${c.listedCal}. Line under the years is P/E.`,
        `قيمة المنشأة إلى EBITDA في نهاية العام، منذ الإدراج في ${c.listedCal}. السطر أسفل الأعوام هو مكرر الربحية.`)),
    ];
    body.innerHTML = `
      <div class="cohead"><div><h3>${c.full}</h3>
        <div class="meta"><b>${c.ticker}</b> ${c.listed ? ` · ${tr("Listed", "أُدرجت في")} ${c.listed}` : ""} ` + (inT(c) ? `· ${F.pct(e.revenue[L] / I.revenue[IL], 0)} ${SCH ? tr("of the two school companies' revenue", "من إيرادات شركتي المدارس") : tr("of industry revenue", "من إيرادات القطاع")}` : `· ${tr("not in the Part 1 total", "خارج مجموع القسم 1")}`) +
        (e.mcap[L] != null ? ` · ${tr("market value", "القيمة السوقية")} ${money(e.mcap[L])}` : "") + `</div></div></div>
      <div class="kpis" id="co-kpis"></div><div class="grid">${grid(cards, key)}</div>`;
    fill(body, key);
    kpis($("co-kpis"), e, c.c);

    const g0 = e.early.lastIndexOf(true) + 1, cg = cagr(e.revenue.slice(g0));   // from the first real year, not the start-up one
    $("f-crev").innerHTML = tr(`${cg == null ? "" : `${cg >= 0 ? "Up" : "Down"} <b>${F.pct(Math.abs(cg))}</b> a year since ${Y[g0]}; `}${F.spct(e.g[L])} in ${Y[L]} against ${F.spct(I.g[IL])} for ${vs || "the industry"}.`,
      `${cg == null ? "" : `${cg >= 0 ? "نمت" : "انخفضت"} الإيرادات <b>${F.pct(Math.abs(cg))}</b> سنوياً منذ ${Y[g0]}. `}التغير في ${Y[L]}: ${F.spct(e.g[L])}، مقابل ${F.spct(I.g[IL])} ${vs ? "لشركتي المدارس معاً" : "للقطاع"}.`);
    revenue("crev", e, t);
    const m0 = Math.max(0, e.em.findIndex(v => v != null)), flat = Math.abs(e.em[L] - e.em[m0]) < 0.005;
    $("f-cmrg").innerHTML = tr(`EBITDA margin <b>${F.pct(e.em[L])}</b>, ` + (flat ? `about where it was in ${Y[m0]}.` : `against ${F.pct(e.em[m0])} in ${Y[m0]}.`) +
      ` Net margin ${F.pct(e.nm[L])}, from ${F.pct(e.nm[m0])}.`,
      `يبلغ هامش EBITDA <b>${F.pct(e.em[L])}</b>، ` + (flat ? `وهو قريب من مستواه في ${Y[m0]}.` : `مقابل ${F.pct(e.em[m0])} في ${Y[m0]}.`) +
      ` هامش صافي الربح ${F.pct(e.nm[L])}، مقابل ${F.pct(e.nm[m0])}.`);
    margins("cmrg", e, t);
    $("f-croic").innerHTML = e.roic[L] == null
      ? tr(`No return on capital for ${Y[L]}: what the company owes is more than it owns.`, `لا يُحسب عائد على رأس المال لعام ${Y[L]}، لأن ما على الشركة يفوق ما تملكه.`)
      : e.wacc[L] == null
      ? tr(`ROIC <b>${F.pct(e.roic[L])}</b>, from ${F.pct(e.roic[0])} in ${Y[0]}. Listed in ${c.listed}, too recently to estimate a cost of capital.`,
        `يبلغ العائد <b>${F.pct(e.roic[L])}</b>، مقابل ${F.pct(e.roic[0])} في ${Y[0]}. أُدرجت الشركة في ${c.listed}، وهي مدة لا تكفي لتقدير تكلفة رأس المال.`)
      : tr(`ROIC <b>${F.pct(e.roic[L])}</b> against the cost of capital of ${F.pct(e.wacc[L])}: ${F.pts(e.roic[L] - e.wacc[L])}. `,
        `يبلغ العائد <b>${F.pct(e.roic[L])}</b> مقابل تكلفة رأس مال قدرها ${F.pct(e.wacc[L])}، بفارق ${F.pts(e.roic[L] - e.wacc[L])}. `) + record(e);
    if (e.revenue[L] == null) {      // it stopped selling, or has not published the year
      const j = lastOf(e.revenue), none = tr(`No revenue figures after ${Y[j]}`, `لا تتوفر أرقام إيرادات بعد عام ${Y[j]}`);
      $("f-crev").innerHTML = `${none}.`;
      $("f-cmrg").innerHTML = none + tr(", so there is no margin to show after that.", "، فلا هامش يُعرض بعد ذلك.");
      $("f-croic").innerHTML = none + tr(", so no return on capital is shown after that.", "، فلا يُعرض عائد على رأس المال بعد ذلك.");
    }
    roic("croic", e, t);
    if (hasMix) {
      const m = mixChart("cmix", e, t, M);
      if (m) $("f-cmix").innerHTML = mixTxt(m, e, M);
    }
    ops.forEach((o, j) => {
      if (!$("c-cop" + j)) return;
      op("cop" + j, e, t, o);
      const v = e[o.key], i0 = v.findIndex(x => x != null), val = FMT[o.fmt], end = L;
      const L1 = lastOf(v);
      $("f-cop" + j).innerHTML = (i0 < L1 ? tr(`From ${val(v[i0])} in ${Y[i0]} to <b>${val(v[L1])}</b>${L1 < end ? " in " + Y[L1] : ""}.`, `من ${val(v[i0])} في ${Y[i0]} إلى <b>${val(v[L1])}</b>${L1 < end ? " في " + Y[L1] : ""}.`) : tr(`<b>${val(v[L1])}</b> in ${Y[L1]}.`, `<b>${val(v[L1])}</b> في ${Y[L1]}.`)) +
        (o.strip && e[o.strip.key] && e[o.strip.key][L1] != null ? ` ${stripName(o)}: ${stripTxt(o.strip.fmt, e[o.strip.key][L1])}.` : "") +
        (L1 < end ? tr(` Not published for ${Y[end]}.`, ` ولم يُنشر لعام ${Y[end]}.`) : "");
    });
    const cf = sum(e.fcf), cd = sum(e.divs);
    $("f-cfcf").innerHTML = tr(`Since ${Y[0]}: <b>${money(cf)}</b> of free cash flow, ` + (cd > 0 ? `${money(cd)} paid in dividends.` : `and no dividend paid.`) +
      (e.fcf[L] > 0 && e.divs[L] > 0 ? ` In ${Y[L]}, ${F.pct(e.divs[L] / e.fcf[L], 0)} of it went out.` : e.fcf[L] <= 0 ? ` Free cash flow was negative in ${Y[L]}.` : ""),
      `منذ ${Y[0]}: <b>${money(cf)}</b> من التدفق النقدي الحر، ` + (cd > 0 ? `و${money(cd)} توزيعات مدفوعة.` : `من دون أي توزيعات.`) +
      (e.fcf[L] > 0 && e.divs[L] > 0 ? ` في ${Y[L]} دُفع ما يعادل ${F.pct(e.divs[L] / e.fcf[L], 0)} منه.` : e.fcf[L] <= 0 ? ` كان التدفق النقدي الحر سالباً في ${Y[L]}.` : ""));
    fcf("cfcf", e, t);
    $("f-ccx").innerHTML = tr(`<b>${money(e.capexp[L])}</b> in ${Y[L]}, ${F.pct(e.capexpct[L])} of revenue. ${vs ? "The two school companies together" : "The industry"} spent ${F.pct(I.capexpct[IL])}.`,
      `<b>${money(e.capexp[L])}</b> في ${Y[L]}، أي ${F.pct(e.capexpct[L])} من الإيرادات. ${vs ? "أنفقت شركتا المدارس معاً" : "أنفق القطاع"} ${F.pct(I.capexpct[IL])}.`);
    if (e.revenue[L] == null) $("f-ccx").innerHTML = e.capexp[L] == null ? tr(`No figure for ${Y[L]}.`, `لا يتوفر رقم لعام ${Y[L]}.`) : tr(`<b>${money(e.capexp[L])}</b> in ${Y[L]}, with no revenue to set it against.`, `<b>${money(e.capexp[L])}</b> في ${Y[L]}، ولا إيرادات تُقاس عليها.`);
    capex("ccx", e, t);
    $("f-cval").innerHTML = e.ev_ebitda[L] == null && e.ebitda[L] <= 0 ? tr(`EBITDA was negative in ${Y[L]}, so there is no EV / EBITDA multiple.`, `كانت EBITDA سالبة في ${Y[L]}، فلا يوجد مكرر لقيمة المنشأة إلى EBITDA.`) + (e.pe[L] != null ? tr(` The shares traded at <b>${F.x(e.pe[L])}</b> earnings.`, ` تداول السهم عند <b>${F.x(e.pe[L])}</b> من الأرباح.`) : "") : e.ev_ebitda[L] == null ? tr("Not listed long enough to show.", "لم يمضِ على الإدراج وقت كافٍ لعرض التقييم.") :
      tr(`<b>${F.x(e.ev_ebitda[L])}</b> EBITDA${e.pe[L] == null ? "" : ` and ${F.x(e.pe[L])} earnings`} ${close}.${e.pe[L] == null && e.np[L] <= 0 ? " There is no P/E in a loss-making year." : ""}`, `<b>${F.x(e.ev_ebitda[L])}</b> من EBITDA${e.pe[L] == null ? "" : ` و${F.x(e.pe[L])} من الأرباح`} ${close}.${e.pe[L] == null && e.np[L] <= 0 ? " لا يوجد مكرر ربحية في عام خسارة." : ""}`) +
      (I.ev_ebitda[IL] != null ? tr(` ${vs ? "The two school companies together trade" : "The industry trades"} at ${F.x(I.ev_ebitda[IL])} EBITDA.`, ` ${vs ? "تُقيَّم شركتا المدارس معاً" : "يُقيَّم القطاع"} عند ${F.x(I.ev_ebitda[IL])} من EBITDA.`) : "");
    valuation("cval", e, t);
  }

  window.Parts.picker(tabs, CO.map(c => c.key), company);
  window.Parts.start();
})();
