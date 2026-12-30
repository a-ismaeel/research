/* Telecom deep dive: wires workbook data into the three tiers.
   Every sentence that carries a number computes it here, so the copy cannot
   drift from the workbook when the model is restated. */
(function () {
  const C = window.Charts, F = C.F;
  const D = window.TELECOM, Y = D.years, E = D.entities;
  const L = Y.length - 1, P = L - 1;            // latest, prior year index
  const $ = id => document.getElementById(id);
  // One script, two languages: every visible string is tr(English, Arabic).
  const AR = document.documentElement.lang === "ar";
  const tr = (en, ar) => AR ? ar : en;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  const CO = [
    { key: "7010-stc", name: "stc", full: tr("Saudi Telecom Company", "شركة الاتصالات السعودية"), ticker: "7010", listed: tr("Jan 2003", "يناير 2003"),
      c: css("--stc"), deep: "#0f5e52", soft: "#a3d8ce" },
    { key: "7020-mobily", name: tr("Mobily", "موبايلي"), full: tr("Etihad Etisalat Company", "شركة اتحاد اتصالات"), ticker: "7020", listed: tr("Dec 2004", "ديسمبر 2004"),
      c: css("--mobily"), deep: "#8f4d06", soft: "#f5c88c" },
    { key: "7030-zain", name: tr("Zain KSA", "زين السعودية"), full: tr("Mobile Telecommunication Company Saudi Arabia", "شركة الاتصالات المتنقلة السعودية"), ticker: "7030", listed: tr("Jul 2008", "يوليو 2008"),
      c: css("--zain"), deep: "#3535a3", soft: "#c3c3f2" },
    { key: "7040-go", name: tr("Etihad GO", "قو للاتصالات"), full: tr("Etihad GO Telecom Company", "شركة اتحاد قو للاتصالات"), ticker: "7040", listed: tr("Mar 2009", "مارس 2009"),
      c: css("--go"), deep: "#662a5e", soft: "#e0b9da" },
  ];
  // Etihad GO has no mobile network, so whatever counts mobile lines is about the other three.
  const MOB = CO.slice(0, 3);
  const IND = { c: css("--ind"), deep: css("--ind-deep"), soft: css("--ind-soft") };

  // ---- derived series ----
  const div = (a, b) => a.map((v, i) => (v == null || !b[i]) ? null : v / b[i]);
  const growth = a => a.map((v, i) => i && a[i - 1] ? v / a[i - 1] - 1 : null);
  const cagr = (a, i0 = 0, i1 = a.length - 1) => Math.pow(a[i1] / a[i0], 1 / (i1 - i0)) - 1;
  // A row that starts late is drawn from its first filled year, never as zeros.
  const since = a => Math.max(0, a.findIndex(v => v != null));
  const scaled = (a, k) => a.map(v => v == null ? null : v / k);
  const neg = a => a.map(v => v == null ? null : -v);
  for (const k in E) {
    const e = E[k];
    e.gm = div(e.gross, e.revenue);
    e.em = div(e.ebitda, e.revenue);
    e.nm = div(e.np, e.revenue);
    e.g = growth(e.revenue);
    e.divs = neg(e.div_paid).map(v => v || 0);
    e.capexp = neg(e.capex);
    e.debtshare = e.debt.map((d, i) => d == null ? null : d / (d + e.equity[i]));
  }
  const I = E.industry;
  const bn = F.amt;   // the page is in billions (sector_data "unit")
  const tone = v => v >= 0 ? "var(--pos)" : "var(--neg)";

  // ---- KPI tiles ----
  function kpis(host, e, color) {
    const L = e.revenue.length - 1, P = L - 1;   // a company that starts later has fewer years
    const d = (a, b) => a / b - 1;
    const tiles = [
      { l: tr("Revenue", "الإيرادات"), v: bn(e.revenue[L]), u: tr("SAR B", "مليار ريال"), dv: d(e.revenue[L], e.revenue[P]), kind: "pct" },
      { l: tr("EBITDA", "EBITDA"), v: bn(e.ebitda[L]), u: tr("SAR B", "مليار ريال"), dv: d(e.ebitda[L], e.ebitda[P]), kind: "pct" },
      { l: tr("Net profit", "صافي الربح"), v: bn(e.np[L]), u: tr("SAR B", "مليار ريال"), dv: d(e.np[L], e.np[P]), kind: "pct" },
      { l: tr("EBITDA margin", "هامش EBITDA"), v: F.n(e.em[L] * 100), u: "%", dv: e.em[L] - e.em[P], kind: "pts" },
      { l: tr("ROIC", "العائد على رأس المال"), v: F.n(e.roic[L] * 100), u: "%", dv: e.roic[L] - e.wacc[L], kind: "spread" },
      e.subs[L] == null ? { l: tr("Days to collect", "أيام التحصيل"), v: F.n(e.dso[L], 0), u: tr("days", "يوماً"), dv: e.dso[P] - e.dso[L], kind: "days" } :
      { l: tr("Mobile subs", "مشتركو الجوال"), v: F.n(e.subs[L] / 1e6), u: tr("m", "مليون"), dv: d(e.subs[L], e.subs[P]), kind: "pct" },
    ];
    host.innerHTML = tiles.map(t => {
      const cls = Math.abs(t.dv) < 0.0005 ? "flat" : t.dv > 0 ? "up" : "dn";
      const txt = t.kind === "pct" ? F.spct(t.dv) : t.kind === "pts" ? F.pts(t.dv)
        : t.kind === "days" ? tr(`${F.n(Math.abs(t.dv), 0)} days ${t.dv > 0 ? "faster" : "slower"}`, `${t.dv > 0 ? "أسرع" : "أبطأ"} بمقدار ${F.n(Math.abs(t.dv), 0)} يوماً`)
        : `${F.pts(t.dv)} <span>${t.dv < 0 ? tr("against WACC", "مقابل تكلفته") : tr("over WACC", "فوق تكلفته")}</span>`;
      return `<div class="kpi"${color ? ` style="border-top-color:${color}"` : ""}><div class="l">${t.l}</div>
        <div class="v">${t.v}<small>${t.u}</small></div><div class="d ${cls}">${txt}</div></div>`;
    }).join("");
  }

  // ================= PART 1: INDUSTRY =================
  kpis($("ind-kpis"), I);

  const gMin = Math.min(...I.g.slice(1));
  $("f-rev").innerHTML = tr(`Revenue has compounded <b>${F.pct(cagr(I.revenue))}</b> a year since ${Y[0]}. ` +
    `${Y[L]} growth of ${F.pct(I.g[L])} was the ${I.g[L] === gMin ? "slowest since " + Y[0] : "latest"}.`,
      `نمت الإيرادات بمعدل سنوي مركب قدره <b>${F.pct(cagr(I.revenue))}</b> منذ ${Y[0]}. ونمو ${Y[L]} البالغ ${F.pct(I.g[L])} ${I.g[L] === gMin ? "هو الأبطأ منذ " + Y[0] : "هو الأحدث"}.`);
  C.bars("#c-rev", {
    years: Y, values: I.revenue, color: IND.soft, deep: IND.c, name: tr("Revenue", "الإيرادات"),
    label: F.amt, tip: F.sarFull,
    strips: [{ name: tr("Growth", "النمو"), values: I.g, fmt: v => F.spct(v), color: v => v < 0 ? "var(--neg)" : "var(--pos)" }],
  });

  $("f-mrg").innerHTML = tr(`EBITDA margin is <b>${F.pct(I.em[L])}</b>, down from ${F.pct(I.em[0])} in ${Y[0]}. ` +
    `Cost of revenue took ${F.pct(I.cor[L] / I.revenue[L], 0)} of sales, from ${F.pct(I.cor[0] / I.revenue[0], 0)}.`,
      `يبلغ هامش EBITDA <b>${F.pct(I.em[L])}</b>، انخفاضاً من ${F.pct(I.em[0])} في ${Y[0]}. واستحوذت تكلفة الإيرادات على ${F.pct(I.cor[L] / I.revenue[L], 0)} من المبيعات، مقابل ${F.pct(I.cor[0] / I.revenue[0], 0)}.`);
  C.lines("#c-mrg", {
    years: Y, fmt: F.pct, axisFmt: F.pct0, min: 0, labW: 96,
    series: [
      { name: tr("Gross", "الإجمالي"), color: IND.soft, values: I.gm, width: 2.5 },
      { name: "EBITDA", color: IND.c, values: I.em, width: 2.5 },
      { name: tr("Net", "الصافي"), color: IND.deep, values: I.nm, width: 2.5 },
    ],
  });

  // Where SAR 100 goes
  const per100 = i => {
    const r = I.revenue[i], s = v => v / r * 100;
    return [
      { name: tr("Cost of revenue", "تكلفة الإيرادات"), color: "#4f666b", value: s(I.cor[i]) },
      { name: tr("Operating costs", "مصروفات التشغيل"), color: "#7d9499", value: s(I.employee[i] + I.marketing[i] + I.ga[i]) },
      { name: tr("Depreciation and amortization", "الإهلاك والإطفاء"), color: "#a8b9bc", value: s(I.dep[i] + I.amort[i]) },
      { name: tr("Finance, other items, zakat and tax", "التمويل وبنود أخرى والزكاة والضريبة"), color: "#d3dddf", value: s(I.interest[i] + I.int_income[i] + I.other_exp[i] + I.tax[i] + I.zakat[i]) },
      { name: tr("Net profit", "صافي الربح"), color: IND.c, value: s(I.np[i]) },
    ];
  };
  const p24 = per100(P), p25 = per100(L);
  $("f-100").innerHTML = tr(`Net profit kept <b>SAR ${F.n(p25[4].value, 1)}</b> of every 100, up from ${F.n(p24[4].value, 1)}. ` +
    `The gain came from below operating profit: other items fell from SAR ${F.n(p24[3].value, 1)} to ${F.n(p25[3].value, 1)}.`,
      `بقي من كل 100 ريال <b>${F.n(p25[4].value, 1)} ريال</b> ربحاً صافياً، مقابل ${F.n(p24[4].value, 1)} في العام السابق. جاءت الزيادة من خارج الربح التشغيلي: انخفضت البنود الأخرى من ${F.n(p24[3].value, 1)} إلى ${F.n(p25[3].value, 1)} ريال.`);
  C.split("#c-100", { rows: [{ label: tr("FY ", "عام ") + Y[P], parts: p24 }, { label: tr("FY ", "عام ") + Y[L], parts: p25 }] });
  $("l-100").innerHTML = p25.map(p => `<span><i style="background:${p.color}"></i>${p.name.replace("Depreciation and amortization", "D&amp;A").replace("Finance, other items, zakat and tax", "Finance, other, zakat").replace("التمويل وبنود أخرى والزكاة والضريبة", "التمويل والزكاة وأخرى")}</span>`).join("");

  const s0 = since(I.subs);
  $("f-subs").innerHTML = tr(`Subscribers are up <b>${F.pct(I.subs[L] / I.subs[s0] - 1, 0)}</b> since ${Y[s0]}, to ${F.n(I.subs[L] / 1e6)}m. ` +
    `Revenue per subscriber was SAR ${F.int(I.arpu[L])}, against ${F.int(I.arpu[P])} in ${Y[P]}.`,
      `ارتفع عدد المشتركين <b>${F.pct(I.subs[L] / I.subs[s0] - 1, 0)}</b> منذ ${Y[s0]} إلى ${F.m(I.subs[L])}. وبلغ الإيراد لكل مشترك ${F.int(I.arpu[L])} ريالاً، مقابل ${F.int(I.arpu[P])} في ${Y[P]}.`);
  C.bars("#c-subs", {
    years: Y.slice(s0), values: scaled(I.subs, 1e6).slice(s0), color: IND.soft, deep: IND.c, name: tr("Subscribers", "المشتركون"),
    label: v => F.n(v), tip: v => F.m(v * 1e6),
    strips: [{ name: tr("Retail revenue per subscriber, SAR", "إيراد التجزئة لكل مشترك، بالريال"), values: I.arpu.slice(s0), fmt: v => F.n(v, 0), color: (v) => "var(--ink-2)" }],
  });

  const spread = I.roic.map((r, i) => r - I.wacc[i]);
  const iW = I.wacc.indexOf(Math.min(...I.wacc));
  $("f-roic").innerHTML = tr(`ROIC has held between ${F.pct(Math.min(...I.roic))} and ${F.pct(Math.max(...I.roic))} for eight years. ` +
    `The cost of capital rose from ${F.pct(I.wacc[iW])} in ${Y[iW]} to <b>${F.pct(I.wacc[L])}</b>, so the spread narrowed from ${F.n(spread[iW] * 100)} to ${F.n(spread[L] * 100)} points.`,
      `بقي العائد على رأس المال بين ${F.pct(Math.min(...I.roic))} و${F.pct(Math.max(...I.roic))} طوال ثمانية أعوام. وارتفعت تكلفة رأس المال من ${F.pct(I.wacc[iW])} في ${Y[iW]} إلى <b>${F.pct(I.wacc[L])}</b>، فضاق الفارق من ${F.n(spread[iW] * 100)} إلى ${F.n(spread[L] * 100)} نقطة.`);
  C.lines("#c-roic", {
    years: Y, fmt: F.pct, axisFmt: F.pct0, min: 0, band: [0, 1],
    series: [
      { name: tr("ROIC", "العائد"), color: IND.c, values: I.roic, width: 2.5 },
      { name: tr("WACC", "التكلفة"), color: "#6f878c", values: I.wacc, width: 2, dash: "5 4" },
    ],
    extraTip: i => [{ k: tr("Spread", "الفارق"), v: F.pts(spread[i]) }],
  });

  const maxCx = Math.max(...I.capex_rev);
  $("f-capex").innerHTML = tr(`Spending is <b>SAR ${bn(I.capexp[L])}B</b>, near its high in riyals, but ${F.pct(I.capex_rev[L])} of revenue is well below the ${F.pct(maxCx, 0)} of the ${Y[I.capex_rev.indexOf(maxCx)]} build.`,
      `يبلغ الإنفاق <b>${F.sar(I.capexp[L])} ريال</b>، قريباً من أعلى مستوياته بالريال. لكنه يعادل ${F.pct(I.capex_rev[L])} من الإيرادات، وهي نسبة أقل كثيراً من ${F.pct(maxCx, 0)} في ذروة البناء عام ${Y[I.capex_rev.indexOf(maxCx)]}.`);
  C.bars("#c-capex", {
    years: Y, values: I.capexp, color: IND.soft, deep: IND.c, name: tr("Capex", "الإنفاق الرأسمالي"),
    label: F.amt, tip: F.sarFull,
    strips: [{ name: tr("% of revenue", "% من الإيرادات"), values: I.capex_rev, fmt: v => F.pct(v, 0), color: () => "var(--ink-2)" }],
  });

  $("f-fcf").innerHTML = tr(`Dividends paid of <b>SAR ${bn(I.divs[L])}B</b> were ${F.n(I.divs[L] / I.fcf[L], 1)} times free cash flow in ${Y[L]}. ` +
    `In ${Y[P]} they were ${F.pct(I.divs[P] / I.fcf[P], 0)} of it.`,
      `بلغت التوزيعات المدفوعة <b>${F.sar(I.divs[L])} ريال</b>، أي ${F.n(I.divs[L] / I.fcf[L], 1)} ضعف التدفق النقدي الحر في ${Y[L]}. وكانت تعادل ${F.pct(I.divs[P] / I.fcf[P], 0)} منه في ${Y[P]}.`);
  C.grouped("#c-fcf", {
    years: Y, fmt: v => F.sarFull(v), labelLast: true, label: v => F.b(v),
    series: [{ name: tr("Free cash flow", "التدفق النقدي الحر"), color: IND.soft, values: I.fcf }, { name: tr("Dividends paid", "التوزيعات المدفوعة"), color: IND.deep, values: I.divs }],
  });

  $("f-val").innerHTML = tr(`The market pays <b>${F.x(I.ev_ebitda[L])}</b> EBITDA, against ${F.x(I.ev_ebitda[0])} in ${Y[0]}. ` +
    `Return on capital was ${F.pct(I.roic[0])} then and is ${F.pct(I.roic[L])} now.`,
      `يدفع السوق <b>${F.x(I.ev_ebitda[L])}</b> من EBITDA، مقابل ${F.x(I.ev_ebitda[0])} في ${Y[0]}. وكان العائد على رأس المال ${F.pct(I.roic[0])} حينها، وهو الآن ${F.pct(I.roic[L])}.`);
  C.bars("#c-val", {
    years: Y, values: I.ev_ebitda, color: IND.soft, deep: IND.c, name: tr("EV / EBITDA", "قيمة المنشأة / EBITDA"),
    label: v => F.x(v), tip: v => F.x(v),
    strips: [{ name: tr("ROIC", "العائد"), values: I.roic, fmt: v => F.pct(v), color: () => "var(--ind)" }],
  });

  const k5 = since(I.g5_cov);
  $("f-5g").innerHTML = tr(`5G reached <b>${F.pct(I.g5_cov[L], 0)}</b> of the population in ${Y[L]}, from ${F.pct(I.g5_cov[k5], 0)} in ${Y[k5]}.`,
      `وصلت شبكة الجيل الخامس إلى <b>${F.pct(I.g5_cov[L], 0)}</b> من السكان في ${Y[L]}، مقابل ${F.pct(I.g5_cov[k5], 0)} في ${Y[k5]}.`);
  C.bars("#c-5g", {
    years: Y.slice(k5), values: I.g5_cov.slice(k5), color: IND.soft, deep: IND.c, name: tr("5G coverage", "تغطية الجيل الخامس"),
    label: v => F.pct(v, 0), tip: v => F.pct(v),
  });

  $("f-cap").innerHTML = tr(`Debt is <b>${F.pct(I.debtshare[L], 0)}</b> of book capital, close to where it was in ${Y[0]}, ` +
    `and interest is covered ${F.n(I.int_cover[L], 0)} times. The balance sheet is not the constraint.`,
      `يشكل الدين <b>${F.pct(I.debtshare[L], 0)}</b> من رأس المال الدفتري، قريباً من مستواه في ${Y[0]}، وتغطي EBITDA الفوائد ${F.n(I.int_cover[L], 0)} مرة. الميزانية ليست هي القيد.`);
  C.stack("#c-cap", {
    years: Y, totalLabel: v => F.b(v),
    series: [{ name: tr("Interest-bearing debt", "الديون"), color: IND.deep, values: I.debt }, { name: tr("Book equity", "حقوق الملكية"), color: IND.soft, values: I.equity }],
    label: (v, s) => F.pct(s, 0), tip: (v, s) => F.sarFull(v) + (s < 1 ? ` (${F.pct(s, 0)})` : ""),
  });

  const discont = I.np_total[P] - I.np[P];
  const otherDrop = I.other_exp[P] - I.other_exp[L];
  $("know").innerHTML = tr(`<b>Four things to know first.</b> Net profit here is from continuing operations. ` +
    `FY${Y[P]} reported profit of SAR ${bn(I.np_total[P])}B includes SAR ${bn(discont)}B from discontinued operations at stc, left out so the years compare. ` +
    `Profit rose ${F.pct(I.np[L] / I.np[P] - 1)} mostly because other expenses fell by SAR ${bn(otherDrop)}B, not because the operating business improved: EBITDA rose ${F.pct(I.ebitda[L] / I.ebitda[P] - 1)}. ` +
    `Operating figures such as subscribers are added up only for years in which all three mobile operators published them. Telecom revenue is never added up across countries here: Zain KSA is also inside the Zain group in Kuwait, so the same business would count twice.`,
      `<b>أربعة أمور ينبغي معرفتها أولاً.</b> صافي الربح هنا من العمليات المستمرة. يشمل الربح المعلن لعام ${Y[P]}، البالغ ${F.sar(I.np_total[P])} ريال، مبلغ ${F.sar(discont)} ريال من عمليات متوقفة لدى stc، وقد استُبعد لتصح المقارنة بين الأعوام. وارتفع الربح ${F.pct(I.np[L] / I.np[P] - 1)} لأن المصروفات الأخرى انخفضت ${F.sar(otherDrop)} ريال في المقام الأول، لا لأن النشاط التشغيلي تحسن: فقد ارتفعت EBITDA بنسبة ${F.pct(I.ebitda[L] / I.ebitda[P] - 1)} فقط. ولا تُجمع الأرقام التشغيلية، مثل عدد المشتركين، إلا في الأعوام التي نشرها فيها مشغلو الجوال الثلاثة. ولا تُجمع إيرادات الاتصالات بين الدول هنا، فزين السعودية محتسبة أيضاً ضمن مجموعة زين في الكويت، وسيُحتسب العمل نفسه مرتين.`);

  const takes = tr([
    ["good", "Returns are steady", `ROIC sat between ${F.pct(Math.min(...I.roic))} and ${F.pct(Math.max(...I.roic))} every year since ${Y[0]}, always above the cost of capital.`],
    ["good", "Light balance sheet", `Debt is ${F.pct(I.debtshare[L], 0)} of book capital and interest is covered ${F.n(I.int_cover[L], 0)} times.`],
    ["good", "Spending is below its peak", `Capex is ${F.pct(I.capex_rev[L], 0)} of revenue, against ${F.pct(maxCx, 0)} in ${Y[I.capex_rev.indexOf(maxCx)]}.`],
    ["bad", "Growth slowed", `Revenue grew ${F.pct(I.g[L])} in ${Y[L]}, the slowest year since ${Y[0]}.`],
    ["bad", "Payouts outran cash", `Dividends paid were ${F.n(I.divs[L] / I.fcf[L], 1)} times free cash flow. That cannot repeat without debt or asset sales.`],
    ["bad", "Margins drift lower", `EBITDA margin fell from ${F.pct(I.em[0])} to ${F.pct(I.em[L])} as low-margin device sales grew.`],
  ], [
    ["good", "العوائد مستقرة", `بقي العائد على رأس المال بين ${F.pct(Math.min(...I.roic))} و${F.pct(Math.max(...I.roic))} كل عام منذ ${Y[0]}، وكان دائماً أعلى من تكلفة رأس المال.`],
    ["good", "ميزانية خفيفة الدين", `يشكل الدين ${F.pct(I.debtshare[L], 0)} من رأس المال الدفتري، وتغطي EBITDA الفوائد ${F.n(I.int_cover[L], 0)} مرة.`],
    ["good", "الإنفاق أدنى من ذروته", `يعادل الإنفاق الرأسمالي ${F.pct(I.capex_rev[L], 0)} من الإيرادات، مقابل ${F.pct(maxCx, 0)} في ${Y[I.capex_rev.indexOf(maxCx)]}.`],
    ["bad", "النمو تباطأ", `نمت الإيرادات ${F.pct(I.g[L])} في ${Y[L]}، وهو أبطأ عام منذ ${Y[0]}.`],
    ["bad", "التوزيعات تجاوزت النقد", `بلغت التوزيعات المدفوعة ${F.n(I.divs[L] / I.fcf[L], 1)} ضعف التدفق النقدي الحر. ولا يمكن تكرار ذلك من دون دين أو بيع أصول.`],
    ["bad", "الهوامش تنخفض تدريجياً", `انخفض هامش EBITDA من ${F.pct(I.em[0])} إلى ${F.pct(I.em[L])} مع نمو مبيعات الأجهزة منخفضة الهامش.`],
  ]);
  $("takes").innerHTML = takes.map(([k, h, p]) => `<div class="take ${k === "bad" ? "bad" : ""}"><h4>${h}</h4><p>${p}</p></div>`).join("");

  // ================= PART 2: COMPARE =================
  const last = (k, i = L) => CO.map(c => E[c.key][k][i]);
  const board = [
    { h: tr("Revenue", "الإيرادات، بالريال"), k: "revenue", f: v => tr("SAR ", "") + F.sar(v) },
    { h: tr("EBITDA margin", "هامش EBITDA"), k: "em", f: F.pct },
    { h: tr("Net margin", "هامش صافي الربح"), k: "nm", f: F.pct },
    { h: tr("ROIC", "العائد على رأس المال"), k: "roic", f: F.pct },
    { h: tr("Free cash flow", "التدفق النقدي الحر، بالريال"), k: "fcf", f: v => tr("SAR ", "") + F.sar(v) },
    { h: tr("Mobile subscribers", "مشتركو الجوال"), k: "subs", f: v => F.m(v) },
    { h: tr("Revenue per subscriber", "الإيراد لكل مشترك، بالريال"), k: "arpu", f: v => tr("SAR ", "") + F.int(v) },
    { h: tr("EV / EBITDA", "قيمة المنشأة / EBITDA"), k: "ev_ebitda", f: F.x },
  ];
  $("board").innerHTML = board.map(b => {
    const vals = last(b.k), mx = Math.max(...vals.map(v => Math.abs(v || 0)));
    return `<div class="mini"><h4>${b.h}</h4>` + CO.map((c, i) =>
      `<div class="row"><span class="nm">${c.name}</span><span class="bar"><i style="width:${vals[i] == null ? 0 : Math.max(2, Math.abs(vals[i]) / mx * 100)}%;background:${c.c}"></i></span><b>${vals[i] == null ? "-" : b.f(vals[i])}</b></div>`).join("") + `</div>`;
  }).join("");

  const shares = CO.map(c => E[c.key].revenue.map((v, i) => v == null ? null : v / I.revenue[i]));
  const up = CO.map((c, k) => ({ n: c.name, d: shares[k][L] - shares[k].find(v => v != null) })).filter(x => x.d > 0.0005);
  $("f-share").innerHTML = tr(`stc takes <b>${F.pct(shares[0][L], 0)}</b> of revenue. The ones to gain share are ${up.map(x => `${x.n}, ${F.pts(x.d)}`).join(", and ")} since ${Y[0]}.`,
      `تستحوذ stc على <b>${F.pct(shares[0][L], 0)}</b> من الإيرادات. وزادت حصة ${up.map(x => `${x.n} ${F.pts(x.d)}`).join(" وحصة ")} منذ ${Y[0]}.`);
  C.stack("#c-share", {
    years: Y, percent: true, height: 260,
    series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].revenue })),
    tip: (v, s) => F.pct(s) + " · " + F.sarFull(v),
  });

  const subsSh = MOB.map(c => E[c.key].subs[L] / I.subs[L]);
  $("f-mix").innerHTML = tr(`stc books <b>${F.pct(shares[0][L], 0)}</b> of revenue with ${F.pct(subsSh[0], 0)} of mobile subscribers. ` +
    `Mobily and Zain KSA serve ${F.pct(subsSh[1] + subsSh[2], 0)} of subscribers for ${F.pct(shares[1][L] + shares[2][L], 0)} of revenue.`,
      `تحقق stc <b>${F.pct(shares[0][L], 0)}</b> من الإيرادات ولديها ${F.pct(subsSh[0], 0)} من مشتركي الجوال. وتخدم موبايلي وزين السعودية معاً ${F.pct(subsSh[1] + subsSh[2], 0)} من المشتركين مقابل ${F.pct(shares[1][L] + shares[2][L], 0)} من الإيرادات.`);
  C.split("#c-mix", {
    rowH: 40, fmt: v => F.n(v, 0) + "%",
    rows: [
      { label: tr("Revenue", "الإيرادات"), parts: CO.map((c, k) => ({ name: c.name, color: c.c, value: shares[k][L] * 100 })) },
      { label: tr("Mobile subscribers", "مشتركو الجوال"), parts: MOB.map((c, k) => ({ name: c.name, color: c.c, value: subsSh[k] * 100 })) },
    ],
  });

  const m = E["7020-mobily"], s = E["7010-stc"];
  const go = E["7040-go"];
  $("f-roicco").innerHTML = tr(`Etihad GO earns the most, <b>${F.pct(go.roic[L])}</b>, on a small amount of capital. Mobily went from ${F.pct(m.roic[0])} to ${F.pct(m.roic[L])}, closing most of the gap to stc, now at ${F.pct(s.roic[L])}.`,
      `تحقق قو للاتصالات أعلى عائد، <b>${F.pct(go.roic[L])}</b>، على رأس مال صغير. وارتفع عائد موبايلي من ${F.pct(m.roic[0])} إلى ${F.pct(m.roic[L])}، فأغلقت معظم الفجوة مع stc البالغ عائدها ${F.pct(s.roic[L])}.`);
  C.lines("#c-roicco", {
    years: Y, fmt: F.pct, axisFmt: F.pct0, min: Math.min(0, ...CO.flatMap(c => E[c.key].roic).filter(v => v != null)),
    series: [...CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].roic })),
      { name: tr("Industry", "القطاع"), color: "#6f878c", values: I.roic, dash: "5 4", width: 1.75 }],
  });

  const items = CO.map(c => ({ name: c.name, color: c.c, a: E[c.key].roic[L], b: E[c.key].wacc[L] }));
  const below = items.filter(it => it.a < it.b);
  const near = items.reduce((p, q) => q.a - q.b < p.a - p.b ? q : p);
  $("f-db").innerHTML = tr(below.length
    ? `${items.filter(it => it.a >= it.b).map(it => it.name).join(" and ")} earn above their cost of capital. <b>${below.map(it => it.name).join(", ")}</b> earns ${F.n((below[0].b - below[0].a) * 100)} points below it.`
    : `All four earn above their cost of capital, <b>${near.name}</b> by only ${F.n((near.a - near.b) * 100)} points.`,
      `${below.length ? items.filter(it => it.a >= it.b).map(it => it.name).join(" و") + " تحققان عائداً أعلى من تكلفة رأس المال. أما <b>" + below[0].name + "</b> فعائدها أدنى منها بمقدار " + F.n((below[0].b - below[0].a) * 100) + " نقطة." : "تحقق الشركات الأربع عائداً أعلى من تكلفة رأس المال، وأضيقها فارقاً <b>" + near.name + "</b> بمقدار " + F.n((near.a - near.b) * 100) + " نقطة."}`);
  C.dumbbell("#c-db", { items, aName: tr("ROIC", "العائد"), bName: tr("WACC", "التكلفة") });

  $("f-ebm").innerHTML = tr(`Mobily leads at <b>${F.pct(m.em[L])}</b>. stc, the largest, went from ${F.pct(s.em[0])} to ${F.pct(s.em[L])}. Etihad GO is at ${F.pct(go.em[L])}.`,
      `تتصدر موبايلي عند <b>${F.pct(m.em[L])}</b>. وانتقلت stc، وهي الأكبر، من ${F.pct(s.em[0])} إلى ${F.pct(s.em[L])}. أما قو للاتصالات فتبلغ ${F.pct(go.em[L])}.`);
  C.lines("#c-ebm", {
    years: Y, fmt: F.pct, axisFmt: F.pct0, min: 0,
    series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].em })),
  });

  const z = E["7030-zain"];
  $("f-cxi").innerHTML = tr(`Zain KSA's capex fell to <b>${F.pct(z.capex_rev[L])}</b> of revenue from ${F.pct(z.capex_rev[0], 0)} in ${Y[0]}, mostly because its tower sale-leaseback moved network cost into lease payments. ` +
    `stc and Mobily still spend ${F.pct(s.capex_rev[L], 0)} and ${F.pct(m.capex_rev[L], 0)}.`,
      `انخفض الإنفاق الرأسمالي لزين السعودية إلى <b>${F.pct(z.capex_rev[L])}</b> من الإيرادات، من ${F.pct(z.capex_rev[0], 0)} في ${Y[0]}، ويعود معظم ذلك إلى بيع أبراجها وإعادة استئجارها، ما نقل التكلفة إلى دفعات الإيجار. وما زالت stc وموبايلي تنفقان ${F.pct(s.capex_rev[L], 0)} و${F.pct(m.capex_rev[L], 0)}.`);
  C.lines("#c-cxi", {
    years: Y, fmt: F.pct, axisFmt: F.pct0, min: 0,
    series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].capex_rev })),
  });

  $("f-evco").innerHTML = tr(`stc trades at <b>${F.x(s.ev_ebitda[L])}</b> EBITDA, against ${F.x(s.ev_ebitda[0])} in ${Y[0]}. Mobily, with the steepest ROIC gain, went from ${F.x(m.ev_ebitda[0])} to ${F.x(m.ev_ebitda[L])}; Zain KSA trades at ${F.x(z.ev_ebitda[L])} and Etihad GO at ${F.x(go.ev_ebitda[L])}.`,
      `تُقيَّم stc عند <b>${F.x(s.ev_ebitda[L])}</b> من EBITDA، مقابل ${F.x(s.ev_ebitda[0])} في ${Y[0]}. وارتفع مكرر موبايلي، صاحبة أكبر تحسن في العائد، من ${F.x(m.ev_ebitda[0])} إلى ${F.x(m.ev_ebitda[L])}. وتُقيَّم زين السعودية عند ${F.x(z.ev_ebitda[L])} وقو للاتصالات عند ${F.x(go.ev_ebitda[L])}.`);
  C.lines("#c-evco", {
    years: Y, fmt: F.x, axisFmt: v => F.n(v, v % 1 ? 1 : 0) + "x", min: 0,
    series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key].ev_ebitda })),
  });

  const cover = CO.map(c => E[c.key].divs[L] / E[c.key].fcf[L]);
  $("f-cash").innerHTML = tr(`stc paid out <b>${F.n(cover[0], 1)} times</b> its free cash flow. Mobily paid ${F.pct(cover[1], 0)} of it, Zain KSA ${F.pct(cover[2], 0)} and Etihad GO ${F.pct(cover[3], 0)}.`,
      `دفعت stc توزيعات تعادل <b>${F.n(cover[0], 1)} ${cover[0] >= 3 ? "أضعاف" : "ضعف"}</b> تدفقها النقدي الحر. ودفعت موبايلي ${F.pct(cover[1], 0)} منه، وزين السعودية ${F.pct(cover[2], 0)}، وقو للاتصالات ${F.pct(cover[3], 0)}.`);
  C.grouped("#c-cash", {
    years: CO.map(c => c.name), fmt: v => F.sarFull(v), labelAll: true, label: v => F.b(v), height: 230,
    series: [{ name: tr("Free cash flow", "التدفق النقدي الحر"), color: "#a9bcc0", values: CO.map(c => E[c.key].fcf[L]) },
      { name: tr("Dividends paid", "التوزيعات المدفوعة"), color: "#33484c", values: CO.map(c => E[c.key].divs[L]) }],
    extraTip: i => [{ k: tr("Paid out", "المدفوع"), v: F.pct(cover[i], 0) + tr(" of FCF", " من التدفق الحر") }],
  });

  // ================= PART 3: COMPANY =================
  const tabs = $("cotabs"), body = $("cobody");
  tabs.innerHTML = CO.map((c, i) => `<button class="cotab" role="tab" aria-selected="${i === 0}" data-k="${c.key}" style="--c:${c.c}"><span class="dot" style="background:${c.c}"></span>${c.name}</button>`).join("");

  // The commentary is in the HTML for every operator. The chosen one's
  // boxes move beside its charts; the others wait in the hidden store.
  const notes = $("conotes"), says = [...notes.children];
  notes.hidden = true;

  function company(key) {
    says.forEach(n => notes.appendChild(n));
    const c = CO.find(x => x.key === key), i0 = E[key].revenue.findIndex(v => v != null);
    // Every chart starts at the company's first year with accounts.
    const e = Object.fromEntries(Object.entries(E[key]).map(([k, a]) => [k, Array.isArray(a) ? a.slice(i0) : a]));
    return draw(c, e, Y.slice(i0), Object.fromEntries(Object.entries(I).map(([k, a]) => [k, a.slice(i0)])));
  }
  function draw(c, e, Y, I) {
    const key = c.key, L = Y.length - 1, P = L - 1, service = e.subs[L] == null;
    document.getElementById("company").style.setProperty("--c", c.c);
    const shareL = e.revenue[L] / I.revenue[L];
    const parts = service
      ? [{ name: tr("Data and internet", "البيانات والإنترنت"), values: e.data_rev }, { name: tr("Voice and interconnection", "الصوت والربط البيني"), values: e.voice_rev }, { name: tr("Consulting and software", "الاستشارات والبرمجيات"), values: e.soft_rev }]
      : [{ name: tr("Retail", "الأفراد"), values: e.retail }, { name: tr("Enterprise", "الأعمال"), values: e.enterprise }, { name: tr("Wholesale", "الجملة"), values: e.wholesale }];
    const gross = key === "7030-zain";   // its three lines add up to more than revenue, so amounts, never shares
    body.innerHTML = `
      <div class="cohead"><div><h3>${c.full}</h3>
        <div class="meta"><b>${c.ticker}</b> · ${tr("Listed", "أُدرجت في")} ${c.listed} · ${F.pct(shareL, shareL < 0.05 ? 1 : 0)} ${tr("of industry revenue", "من إيرادات القطاع")} · ${tr("market value", "القيمة السوقية")} ${F.sarFull(e.mcap[L])}</div></div></div>
      <div class="kpis" id="co-kpis"></div>
      <div class="grid">
        <div class="card"><h3>${tr("Revenue and growth", "الإيرادات والنمو")}</h3><p class="find" id="cf-rev"></p><div class="chart" id="cc-rev"></div>
          <p class="note">${tr("SAR billions. Line under the years is growth on the prior year.", "بمليارات الريالات. السطر أسفل الأعوام هو النمو عن العام السابق.")}</p></div>
        <div data-slot="rev"></div>
        <div class="card"><h3>${tr("Margins", "الهوامش")}</h3><p class="find" id="cf-mrg"></p><div class="chart" id="cc-mrg"></div>
          <p class="note">${tr("% of revenue.", "% من الإيرادات.")}</p></div>
        <div data-slot="mrg"></div>
        <div class="card"><h3>${tr("Return on capital against its cost", "العائد على رأس المال مقابل تكلفته")}</h3><p class="find" id="cf-roic"></p><div class="chart" id="cc-roic"></div>
          <p class="note">${tr("Shaded green where ROIC beats WACC (dashed), red where it falls short.", "المساحة الملونة حيث يتجاوز العائد التكلفة (الخط المتقطع)، والحمراء حيث يقل عنها.")}</p></div>
        <div data-slot="roic"></div>
        <div class="card"><h3>${service ? tr("Revenue by service", "الإيرادات بحسب الخدمة") : tr("Revenue by customer", "الإيرادات بحسب العميل")}</h3><p class="find" id="cf-seg"></p><div class="chart" id="cc-seg"></div>
          ${gross ? `<p class="note">${tr("SAR billions, before sales between group units are removed.", "بمليارات الريالات، قبل استبعاد المبيعات بين وحدات المجموعة.")}</p>` : ""}<div class="legend"><span><i style="background:${c.deep}"></i>${parts[0].name}</span><span><i style="background:${c.c}"></i>${parts[1].name}</span><span><i style="background:${c.soft}"></i>${parts[2].name}</span></div></div>
        <div data-slot="seg"></div>
        ${service ? "" : `<div class="card"><h3>${tr("Subscribers and what they pay", "المشتركون وما يدفعونه")}</h3><p class="find" id="cf-subs"></p><div class="chart" id="cc-subs"></div>
          <p class="note">${tr("Mobile subscribers, millions. Line under the years is retail revenue per subscriber, SAR.", "مشتركو الجوال بالملايين. السطر أسفل الأعوام هو إيراد التجزئة لكل مشترك بالريال.")}</p></div>
        <div data-slot="subs"></div>`}
        <div class="card"><h3>${tr("Free cash flow and dividends", "التدفق النقدي الحر والتوزيعات")}</h3><p class="find" id="cf-fcf"></p><div class="chart" id="cc-fcf"></div>
          <div class="legend"><span><i style="background:${c.soft}"></i>${tr("Free cash flow", "التدفق النقدي الحر")}</span><span><i style="background:${c.deep}"></i>${tr("Dividends paid", "التوزيعات المدفوعة")}</span></div></div>
        <div data-slot="fcf"></div>
        <div class="card"><h3>${tr("Capital expenditure", "الإنفاق الرأسمالي")}</h3><p class="find" id="cf-cx"></p><div class="chart" id="cc-cx"></div>
          <p class="note">${tr("SAR billions. Line under the years is % of revenue.", "بمليارات الريالات. السطر أسفل الأعوام هو النسبة من الإيرادات.")}</p></div>
        <div data-slot="cx"></div>
        <div class="card"><h3>${tr("Valuation", "التقييم")}</h3><p class="find" id="cf-val"></p><div class="chart" id="cc-val"></div>
          <p class="note">${tr("EV / EBITDA at year end. Line under the years is P/E.", "قيمة المنشأة إلى EBITDA في نهاية العام. السطر أسفل الأعوام هو مكرر الربحية.")}</p></div>
        <div data-slot="val"></div>
      </div>`;
    body.querySelectorAll("[data-slot]").forEach(s =>
      s.replaceWith(says.find(n => n.dataset.co === key && n.dataset.say === s.dataset.slot)));
    kpis($("co-kpis"), e, c.c);
    const gk = { color: c.soft, deep: c.c };

    $("cf-rev").innerHTML = tr(`Up <b>${F.pct(cagr(e.revenue))}</b> a year since ${Y[0]}; ${F.spct(e.g[L])} in ${Y[L]} against ${F.spct(I.g[L])} for the industry.`,
      `نمت الإيرادات <b>${F.pct(cagr(e.revenue))}</b> سنوياً منذ ${Y[0]}. وبلغ النمو ${F.pct(e.g[L])} في ${Y[L]}، مقابل ${F.pct(I.g[L])} للقطاع.`);
    C.bars("#cc-rev", { years: Y, values: e.revenue, ...gk, name: tr("Revenue", "الإيرادات"), label: F.amt, tip: F.sarFull,
      strips: [{ name: tr("Growth", "النمو"), values: e.g, fmt: v => F.spct(v), color: v => tone(v) }] });

    $("cf-mrg").innerHTML = tr(`EBITDA margin <b>${F.pct(e.em[L])}</b>, ` +
      (Math.abs(e.em[L] - e.em[0]) < 0.005 ? `about where it was in ${Y[0]}.` : `against ${F.pct(e.em[0])} in ${Y[0]}.`) +
      ` Net margin ${F.pct(e.nm[L])}, from ${F.pct(e.nm[0])}.`,
      `يبلغ هامش EBITDA <b>${F.pct(e.em[L])}</b>، ${Math.abs(e.em[L] - e.em[0]) < 0.005 ? "وهو قريب من مستواه في " + Y[0] + "." : "مقابل " + F.pct(e.em[0]) + " في " + Y[0] + "."} وهامش صافي الربح ${F.pct(e.nm[L])}، مقابل ${F.pct(e.nm[0])}.`);
    C.lines("#cc-mrg", { years: Y, fmt: F.pct, axisFmt: F.pct0, min: Math.min(0, ...e.nm),
      series: [{ name: tr("Gross", "الإجمالي"), color: c.soft, values: e.gm, width: 2.5 }, { name: "EBITDA", color: c.c, values: e.em, width: 2.5 }, { name: tr("Net", "الصافي"), color: c.deep, values: e.nm, width: 2.5 }] });

    const sp = e.roic[L] - e.wacc[L];
    const priced = e.wacc.filter(v => v != null).length;          // no cost of capital while trading was suspended
    const yrsAbove = e.roic.filter((r, i) => e.wacc[i] != null && r > e.wacc[i]).length;
    $("cf-roic").innerHTML = tr(`ROIC <b>${F.pct(e.roic[L])}</b> against the cost of capital of ${F.pct(e.wacc[L])}: ${F.pts(sp)}. ` + (yrsAbove === 0 ? `Below its cost in every year since ${Y[0]}.` : yrsAbove === priced ? `Above its cost in every year since ${Y[0]}.` : `Above its cost in ${yrsAbove} of ${priced} years.`),
      `يبلغ العائد <b>${F.pct(e.roic[L])}</b> مقابل تكلفة رأس مال قدرها ${F.pct(e.wacc[L])}، بفارق ${F.pts(sp)}. ${yrsAbove === 0 ? "وهو دون تكلفته في كل عام منذ " + Y[0] + "." : yrsAbove === priced ? "وهو أعلى من تكلفته في كل عام منذ " + Y[0] + "." : "وكان أعلى من تكلفته في " + yrsAbove + " من " + priced + " أعوام."}`);
    C.lines("#cc-roic", { years: Y, fmt: F.pct, axisFmt: F.pct0, min: Math.min(0, ...e.roic), band: [0, 1], bandColor: c.soft,
      series: [{ name: tr("ROIC", "العائد"), color: c.c, values: e.roic, width: 2.5 }, { name: tr("WACC", "التكلفة"), color: "#6f878c", values: e.wacc, width: 2, dash: "5 4" }],
      extraTip: i => [{ k: tr("Spread", "الفارق"), v: e.wacc[i] == null ? "-" : F.pts(e.roic[i] - e.wacc[i]) }] });

    const s0 = since(parts[0].values), SY = Y.slice(s0), sp3 = parts.map((p, k) => ({ ...p, values: p.values.slice(s0), color: [c.deep, c.c, c.soft][k] }));
    const segT = i => parts.reduce((t, p) => t + (p.values[i] || 0), 0), sh = (k, i) => F.pct(parts[k].values[i] / segT(i), 0);
    $("cf-seg").innerHTML = service
      ? tr(`Data and internet brought in <b>${sh(0, L)}</b> of revenue. Voice and interconnection went from ${sh(1, s0)} in ${Y[s0]} to ${sh(1, L)}.`,
        `حققت البيانات والإنترنت <b>${sh(0, L)}</b> من الإيرادات. وانتقلت حصة الصوت والربط البيني من ${sh(1, s0)} في ${Y[s0]} إلى ${sh(1, L)}.`)
      : gross ? tr(`Retail brought in <b>${F.money(e.retail[L])}</b> in ${Y[L]}, against ${F.money(e.retail[s0])} in ${Y[s0]}.`,
        `حقق قطاع الأفراد <b>${F.money(e.retail[L])}</b> في ${Y[L]}، مقابل ${F.money(e.retail[s0])} في ${Y[s0]}.`)
      : tr(`Retail is <b>${sh(0, L)}</b> of reported segment revenue. Enterprise went from ${sh(1, s0)} in ${Y[s0]} to ${sh(1, L)}.`,
        `يشكل قطاع الأفراد <b>${sh(0, L)}</b> من إيرادات القطاعات المعلنة. وانتقلت حصة قطاع الأعمال من ${sh(1, s0)} في ${Y[s0]} إلى ${sh(1, L)}.`);
    if (gross) C.grouped("#cc-seg", { years: SY, fmt: v => F.sarFull(v), labelAll: true, label: v => F.b(v), series: sp3 });
    else C.stack("#cc-seg", { years: SY, percent: true, series: sp3,
      label: (v, s) => F.n(s * 100, 0), tip: (v, s) => F.pct(s, 0) + " · " + F.sarFull(v) });

    if (!service) {
    $("cf-subs").innerHTML = tr(`<b>${F.n(e.subs[L] / 1e6)}m</b> subscribers, ${F.spct(e.subs[L] / e.subs[P] - 1)} on the year. Each paid SAR ${F.int(e.arpu[L])} in retail revenue, ${F.spct(e.arpu[L] / e.arpu[P] - 1)}.`,
      `<b>${F.m(e.subs[L])}</b> مشترك، بتغير ${F.spct(e.subs[L] / e.subs[P] - 1)} خلال العام. وبلغ إيراد التجزئة من كل مشترك ${F.int(e.arpu[L])} ريالاً، بتغير ${F.spct(e.arpu[L] / e.arpu[P] - 1)}.`);
    const b0 = since(e.subs);
    C.bars("#cc-subs", { years: Y.slice(b0), values: scaled(e.subs, 1e6).slice(b0), ...gk, name: tr("Subscribers", "المشتركون"), label: v => F.n(v), tip: v => F.m(v * 1e6),
      strips: [{ name: tr("Retail revenue per subscriber, SAR", "إيراد التجزئة لكل مشترك، بالريال"), values: e.arpu.slice(b0), fmt: v => F.n(v, 0), color: () => "var(--ink-2)" }] });
    }

    const cum = (a) => a.reduce((x, y) => x + (y || 0), 0);
    $("cf-fcf").innerHTML = tr(`Since ${Y[0]}: <b>SAR ${F.sar(cum(e.fcf))}</b> of free cash flow, SAR ${F.sar(cum(e.divs))} paid in dividends. In ${Y[L]}, ${F.pct(e.divs[L] / e.fcf[L], 0)} of it went out.`,
      `منذ ${Y[0]}: <b>${F.sar(cum(e.fcf))} ريال</b> من التدفق النقدي الحر، و${F.sar(cum(e.divs))} ريال توزيعات مدفوعة. وفي ${Y[L]} دُفع ما يعادل ${F.pct(e.divs[L] / e.fcf[L], 0)} منه.`);
    C.grouped("#cc-fcf", { years: Y, fmt: v => F.sarFull(v), labelLast: true, label: v => F.b(v),
      series: [{ name: tr("Free cash flow", "التدفق النقدي الحر"), color: c.soft, values: e.fcf }, { name: tr("Dividends paid", "التوزيعات المدفوعة"), color: c.deep, values: e.divs }] });

    $("cf-cx").innerHTML = tr(`<b>SAR ${F.sar(e.capexp[L])}</b> in ${Y[L]}, ${F.pct(e.capex_rev[L])} of revenue. The industry spent ${F.pct(I.capex_rev[L])}.`,
      `<b>${F.sar(e.capexp[L])} ريال</b> في ${Y[L]}، أي ${F.pct(e.capex_rev[L])} من الإيرادات. وأنفق القطاع ${F.pct(I.capex_rev[L])}.`);
    C.bars("#cc-cx", { years: Y, values: e.capexp, ...gk, name: tr("Capex", "الإنفاق الرأسمالي"), label: F.amt, tip: F.sarFull,
      strips: [{ name: tr("% of revenue", "% من الإيرادات"), values: e.capex_rev, fmt: v => F.pct(v, 0), color: () => "var(--ink-2)" }] });

    $("cf-val").innerHTML = tr(`<b>${F.x(e.ev_ebitda[L])}</b> EBITDA and ${F.x(e.pe[L])} earnings at the ${Y[L]} close. The industry trades at ${F.x(I.ev_ebitda[L])} EBITDA.`,
      `<b>${F.x(e.ev_ebitda[L])}</b> من EBITDA و${F.x(e.pe[L])} من الأرباح عند إغلاق ${Y[L]}. ويُقيَّم القطاع عند ${F.x(I.ev_ebitda[L])} من EBITDA.`);
    C.bars("#cc-val", { years: Y, values: e.ev_ebitda, ...gk, name: tr("EV / EBITDA", "قيمة المنشأة / EBITDA"), label: v => F.x(v), tip: v => F.x(v),
      strips: [{ name: tr("P/E", "مكرر الربحية"), values: e.pe, fmt: v => v == null || v < 0 || v > 100 ? tr("n/m", "-") : F.n(v, 0) + "x", color: () => "var(--ink-2)" }] });
  }

  window.Parts.picker(tabs, CO.map(c => c.key), company);
  window.Parts.start();
})();
