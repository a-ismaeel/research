/* Banks, insurers, investment holdings and capital markets: the same three
   parts as industry.js, but the charts are declared in finance_data.py and
   return on equity against its cost replaces ROIC against WACC.

   Every label arrives as a pair, [English, Arabic]. The written commentary sits
   in #says and moves beside the chart it names, as on every other page. */
(function () {
  const C = window.Charts, F = C.F, S = window.SECTOR, E = S.entities, Y = S.years, L = Y.length - 1;
  const AR = document.documentElement.lang === "ar", tr = (en, ar) => AR ? ar : en, T = q => q[AR ? 1 : 0];
  const w = s => AR ? (window.WORDS || {})[s] || s : s, $ = id => document.getElementById(id);
  const CU = S.currency, MM = !F.big(), money = v => F.money(v);
  const CO = S.companies.map(c => ({ ...c, name: w(c.name), full: w(c.full), listed: w(c.listed) }));
  const SOLO = CO.length === 1, MANY = CO.length > 4, BIG = CO.length > 6, I = E.industry;
  const inT = (c, y = Y[L]) => S.span[c.key] && S.span[c.key][0] <= y && y <= S.span[c.key][1];
  const OUT = CO.filter(c => !inT(c));
  const listOf = a => AR ? a.join(" و") : a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const num = n => ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || String(n);
  const yearsAr = n => ["", "عام واحد", "عامان", "ثلاثة أعوام", "أربعة أعوام", "خمسة أعوام", "ستة أعوام", "سبعة أعوام", "ثمانية أعوام"][n];
  const countAr = n => ["", "شركة واحدة", "شركتان", "ثلاث شركات", "أربع شركات", "خمس شركات", "ست شركات", "سبع شركات", "ثماني شركات", "تسع شركات", "عشر شركات"][n] || `${n} ${n % 100 >= 11 || n % 100 === 0 ? "شركة" : "شركات"}`;

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, k) => "#" + hex(h).map((v, i) => Math.round(v + (hex(t)[i] - v) * k).toString(16).padStart(2, "0")).join("");
  CO.forEach(c => { c.deep = mix(c.c, "#000000", 0.38); c.soft = mix(c.c, "#ffffff", 0.6); c.star = c.name + (inT(c) ? "" : " *"); });
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const IND = { soft: css("--ind-soft"), line: css("--ind"), dk: css("--ind-deep") };
  // Up to seven parts in one column: the page's three tones, then neutrals and an accent.
  const tones = t => [t.line, t.soft, t.dk, "#c3ccce", "#d9a441", "#8a9da1", "#e3d3b1"];

  // One argument each: a chart also passes the bar's position, which F.pct would read as decimals.
  const FMT = { pct: v => F.pct(v), pct0: v => F.pct0(v).replace(/^-0%$/, "0%"), pct2: v => F.pct(v, 2), spct: v => F.spct(v), x: v => F.x(v), x2: v => v == null ? F.x(v) : F.n(v, 2) + "x", mon: money, amt: F.amt, n0: v => F.n(v, 0) };
  const lab = f => f === "mon" ? F.amt : FMT[f];
  const hasV = a => !!a && a.some(v => v != null);
  const firstOf = a => a.findIndex(v => v != null), lastOf = a => a.length - 1 - [...a].reverse().findIndex(v => v != null);
  const seen = (a, b, f) => FMT[f](a) === FMT[f](b);

  const low = q => T(q).charAt(0).toLowerCase() + T(q).slice(1);
  // ---- cards ----
  const says = [...document.querySelectorAll("#says > .say")];
  const sayFor = (id, co) => says.find(n => n.dataset.say === id && (n.dataset.co || "") === (co || ""));
  const card = (id, title, note) => `<div class="card" data-id="${id}"><h3>${title}</h3><p class="find" id="f-${id}"></p><div class="chart" id="c-${id}"></div>${note ? `<p class="note">${note}</p>` : ""}<div class="legend" id="l-${id}"></div></div>`;
  const legend = (id, items) => { const n = $("l-" + id); if (n) n.innerHTML = items.map(([c, t, cls]) => `<span><i class="${cls || ""}" style="background:${c}"></i>${t}</span>`).join(""); };
  const wide = c => c.replace('class="card"', 'class="card wide"'), idOf = c => c.match(/data-id="([^"]+)"/)[1];
  const grid = (cards, co) => cards.map(c => sayFor(idOf(c), co) ? c + `<div data-slot="${idOf(c)}"></div>` : wide(c)).join("");
  const above = cards => cards.map(c => sayFor(idOf(c)) ? `<div class="over wide"><div data-slot="${idOf(c)}"></div>${c}</div>` : wide(c)).join("");
  const fill = (host, co) => host.querySelectorAll("[data-slot]").forEach(s => s.replaceWith(sayFor(s.dataset.slot, co)));

  // ---- a declared chart ----
  const breaksOf = (k, d, ck) => { const b = S.base[k] || {}; return d.rules || b.all || (b.on || []).includes(ck) ? b.breaks || [] : []; };
  const live = (e, d) => d.type === "band" ? hasV(e.roe) : (d.type === "stack" || d.type === "signed" || d.type === "per100" || d.type === "ratio") ? d.parts.filter(([k]) => hasV(e[k])).length > 1
    : d.type === "lines" || d.type === "grouped" ? d.series.some(([k]) => hasV(e[k])) : hasV(e[d.key]);
  // Years a chart can show: every year with a figure, none before the first.
  const span = (keys, e, ys) => { const on = ys.map((_, i) => keys.some(k => e[k] && e[k][i] != null)), a = on.indexOf(true), b = on.lastIndexOf(true); return ys.map((_, i) => i).slice(a, b + 1); };
  const split100 = (e, d) => d.parts.some(([k]) => e[k] && e[k].some(v => v < 0));
  const amounts = tr(`${CU.code} ${MM ? "millions" : "billions"}`, `${MM ? "بملايين" : "بمليارات"} ${CU.pl}`);
  const noteOf = (e, d) => {
    if (d.type === "per100") return tr("What is taken from each 100, by year. A gain sits below zero.", "ما يُقتطع من كل 100، عاماً بعد عام. وما كان مكسباً يظهر تحت الصفر.");
    let n = d.n && T(d.n);
    if (n && d.strip && !hasV(e[d.strip[0]])) n = n.replace(/ (Line under the years|السطر أسفل الأعوام).*$/, "");      // that line is empty here
    if (d.type !== "stack" || !split100(e, d)) return n || tr(`% of ${d.of[0]}.`, `% من ${d.of[1]}.`);
    return tr(`${amounts}. Bars below zero are losses.`, `${amounts}. والأعمدة تحت الصفر خسائر.`);
  };

  function draw(id, key, ck, e, t) {
    const d = S.charts[ck], ys = e.Y || Y, brk = breaksOf(key, d, ck), f = $("f-" + id);
    const cut = (ix, a) => ix.map(i => a[i] == null ? null : a[i]), yr = ix => ix.map(i => ys[i]);
    if (d.type === "band") {
      const c = hasV(e.coe), ix = span(["roe"], e, ys);
      C.lines("#c-" + id, { years: yr(ix), fmt: F.pct, axisFmt: F.pct0, breaks: brk, min: Math.min(0, ...e.roe.filter(v => v != null)), band: c ? [0, 1] : null, bandColor: t === IND ? undefined : t.soft, dots: true,
        series: [{ name: tr("Return", "العائد"), color: t.line, values: cut(ix, e.roe), width: 2.5 }, ...(c ? [{ name: tr("Cost", "التكلفة"), color: "#6f878c", values: cut(ix, e.coe), width: 2, dash: "5 4" }] : [])] });
      const n = lastOf(e.roe), g = e.coe[n];
      f.innerHTML = g == null ? tr(`Return <b>${F.pct(e.roe[n])}</b> in ${ys[n]}. No estimate of its cost.`, `العائد في ${ys[n]}: <b>${F.pct(e.roe[n])}</b>. ولا يوجد تقدير لتكلفته.`)
        : tr(`Return <b>${F.pct(e.roe[n])}</b> in ${ys[n]}, against a cost of ${F.pct(g)}: ${F.pts(e.roe[n] - g)}.`, `العائد في ${ys[n]}: <b>${F.pct(e.roe[n])}</b>، مقابل تكلفة قدرها ${F.pct(g)}، بفارق ${F.pts(e.roe[n] - g)}.`);
      return;
    }
    if (d.type === "bars") {
      const v = e[d.key], ix = span([d.key], e, ys), s = d.strip && hasV(e[d.strip[0]]) ? d.strip : null, n = lastOf(v), a = firstOf(v);
      C.bars("#c-" + id, { years: yr(ix), values: cut(ix, v), color: t.soft, deep: t.line, name: T(d.t), label: lab(d.fmt), tip: FMT[d.fmt], breaks: brk,
        strips: s ? [{ name: T(s[2]), values: cut(ix, e[s[0]]), fmt: v => s[1] === "x" && v > 100 ? tr("n/m", "-") : FMT[s[1]](v), color: s[1] === "spct" ? v => v >= 0 ? "var(--pos)" : "var(--neg)" : () => "var(--ink-2)" }] : [] });
      f.innerHTML = a === n ? tr(`<b>${FMT[d.fmt](v[n])}</b> in ${ys[n]}.`, `${ys[n]}: <b>${FMT[d.fmt](v[n])}</b>.`)
        : tr(`<b>${FMT[d.fmt](v[n])}</b> in ${ys[n]}, ${seen(v[n], v[n - 1] == null ? NaN : v[n - 1], d.fmt) ? "the same as" : "against"} ${FMT[d.fmt](v[n - 1] == null ? v[a] : v[n - 1])} in ${ys[v[n - 1] == null ? a : n - 1]}.`,
          `<b>${FMT[d.fmt](v[n])}</b> في ${ys[n]}، مقابل ${FMT[d.fmt](v[n - 1] == null ? v[a] : v[n - 1])} في ${ys[v[n - 1] == null ? a : n - 1]}.`);
      return;
    }
    if (d.type === "lines" || d.type === "grouped") {
      const on = d.series.filter(([k]) => hasV(e[k])), ix = span(on.map(q => q[0]), e, ys), c = [t.line, d.type === "grouped" ? t.soft : t.dk, "#d9a441"];
      const ser = on.map(([k, n], j) => ({ name: T(n), color: c[j], values: cut(ix, e[k]), width: 2.5 })), n = ix[ix.length - 1];
      if (d.type === "lines") C.lines("#c-" + id, { years: yr(ix), fmt: FMT[d.fmt], axisFmt: F.pct0, min: d.min != null ? d.min : Math.min(0, ...ser.flatMap(s => s.values).filter(v => v != null)), series: ser, dots: true, breaks: brk });
      else { C.grouped("#c-" + id, { years: yr(ix), series: ser, fmt: FMT[d.fmt], label: lab(d.fmt), labelLast: true, breaks: brk }); legend(id, ser.map(s => [s.color, s.name])); }
      f.innerHTML = `${ys[n]}: ` + on.filter(([k]) => e[k][n] != null).map(([k, q], j) => `${AR ? T(q) : j ? low(q) : T(q)} ${j ? FMT[d.fmt](e[k][n]) : `<b>${FMT[d.fmt](e[k][n])}</b>`}`).join(tr(", ", "، ")) + ".";
      return;
    }
    // parts of a whole
    const on = d.parts.filter(([k]) => hasV(e[k])), tone = tones(t), ix0 = span(on.map(q => q[0]), e, ys);
    legend(id, on.map(([, n], j) => [tone[j % 7], T(n)]));
    if (d.type === "per100" || d.type === "ratio") {
      const tot = e[d.total], ix = ix0.filter(i => tot[i] != null && (d.type === "ratio" || tot[i] > 0));
      const at = (k, i) => e[k][i] == null ? null : d.type === "ratio" ? e[k][i] * 100 : e[k][i] / tot[i] * 100;
      C.signed("#c-" + id, { years: yr(ix), breaks: brk, series: on.map(([k, n], j) => ({ name: T(n), color: tone[j % 7], values: ix.map(i => at(k, i)) })),
        label: v => F.n(v, 0), tip: v => F.n(v, 1), totals: ix.map(i => d.type === "ratio" ? tot[i] * 100 : null), totalLabel: d.type === "ratio" ? v => F.n(v, 1) : null, totalName: tr("Combined ratio", "النسبة المجمعة") });
      const n = ix[ix.length - 1], k = on[on.length - 1][0];
      f.innerHTML = d.type === "ratio" ? tr(`<b>${F.n(tot[n] * 100, 1)}</b> of each 100 went out in ${ys[n]}, claims taking ${F.n(e.cl[n] * 100, 1)}.`, `خرج <b>${F.n(tot[n] * 100, 1)}</b> من كل 100 في ${ys[n]}، منها ${F.n(e.cl[n] * 100, 1)} للمطالبات.`)
        : tr(`<b>${F.n(at(k, n), 0)}</b> of each 100 was left as profit in ${ys[n]}, against ${F.n(at(k, ix[0]), 0)} in ${ys[ix[0]]}.`, `بقي <b>${F.n(at(k, n), 0)}</b> من كل 100 ربحاً في ${ys[n]}، مقابل ${F.n(at(k, ix[0]), 0)} في ${ys[ix[0]]}.`);
      return;
    }
    const neg = d.type === "signed" || split100(e, d), sum = i => on.reduce((a, [k]) => a + (e[k][i] || 0), 0), n = [...ix0].reverse().find(i => on.some(([k]) => e[k][i])) ?? ix0[ix0.length - 1];
    // The largest part that has a name of its own: "other" is not an answer.
    const vals = on.map(([k]) => e[k][n] || 0), own = on.map(([, q]) => !/^(Other|Everything)/.test(q[0])), j = vals.indexOf(Math.max(...vals.filter((_, i) => own[i]))), [, nm] = on[j];
    if (neg) {
      C.signed("#c-" + id, { years: yr(ix0), breaks: brk, series: on.map(([k, n], j) => ({ name: T(n), color: tone[j % 7], values: cut(ix0, e[k]) })), label: F.amt, tip: money, totals: ix0.map(sum), totalLabel: F.amt });
      f.innerHTML = tr(`Largest in ${ys[n]}: ${low(nm)}, <b>${money(vals[j])}</b>.`, `الأكبر في ${ys[n]}: ${T(nm)}، <b>${money(vals[j])}</b>.`);
    } else {
      C.stack("#c-" + id, { years: yr(ix0), percent: true, breaks: brk, series: on.map(([k, n], j) => ({ name: T(n), color: tone[j % 7], values: cut(ix0, e[k]) })), label: (v, s) => F.n(s * 100, 0),
        tip: (v, s) => F.pct(s, 0) + (Math.abs(sum(n) - 1) < 0.02 ? "" : " · " + money(v)) });
      f.innerHTML = tr(`Largest in ${ys[n]}: ${low(nm)}, <b>${F.pct(vals[j] / sum(n), 0)}</b>.`, `الأكبر في ${ys[n]}: ${T(nm)}، <b>${F.pct(vals[j] / sum(n), 0)}</b>.`);
    }
  }
  const cardOf = (id, e, ck) => card(id, T(S.charts[ck].t), noteOf(e, S.charts[ck]));

  // ---- the page ----
  const secs = S.p1.map(([h, ks]) => [h, ks.filter(k => live(I, S.charts[k]))]);
  const part = n => `<div class="num">${tr("PART", "القسم")} ${n}</div>`;
  const outTxt = OUT.length ? tr(` * ${listOf(OUT.map(c => c.name))} ${OUT.length > 1 ? "are" : "is"} not in the FY${Y[L]} total.`, ` * لا يشمل مجموع ${Y[L]}: ${listOf(OUT.map(c => c.name))}.`) : "";
  const nIn = CO.length - OUT.length;
  const head1 = SOLO ? `<div class="num">${tr("ONE COMPANY", "شركة واحدة")}</div><h2>${CO[0].name}${tr(", ", "، ")}<em>${tr("the whole listed industry", "كل القطاع المدرج")}</em></h2>
      <p>${CO[0].full}${CO[0].full.endsWith(".") ? "" : "."} ${tr("Every chart is its accounts.", "كل الرسوم من قوائمها المالية.")}</p>`
    : `${part(1)}<h2>${tr("The industry, <em>as one business</em>", "القطاع، <em>كشركة واحدة</em>")}</h2>
      <p>${OUT.length ? tr(`${num(nIn)[0].toUpperCase() + num(nIn).slice(1)} companies added together: ${listOf(CO.filter(c => inT(c)).map(c => c.name))}. The others are in Parts 2 and 3.`, `${countAr(nIn)} مجموعة معاً: ${listOf(CO.filter(c => inT(c)).map(c => c.name))}. أما البقية ففي القسمين 2 و3.`)
        : tr(`${num(nIn)[0].toUpperCase() + num(nIn).slice(1)} companies added together.`, `${countAr(nIn)} مجموعة معاً.`)}</p>`;
  const p2 = S.p2.filter(([id, k]) => id === "share" || id === "db" || CO.some(c => hasV(E[c.key][k])));
  const p2card = ([id, k]) => id === "share" ? card(id, tr(`Who earns the ${S.rev_name[0]}`, `الحصص من ${S.rev_name[1]}`), tr(`% of the industry's ${S.rev_name[0]}.`, `% من ${S.rev_name[1]} للقطاع.`))
    : id === "roeco" ? card(id, tr("Return on equity", "العائد على حقوق المساهمين"), MANY ? tr(`Industry: ${F.pct(I.roe[L])}.`, `القطاع: ${F.pct(I.roe[L])}.`) : tr("Dashed line is the industry.", "الخط المتقطع هو القطاع."))
    : id === "db" ? card(id, tr(`Return against cost of equity, FY${Y[L]}`, `العائد مقابل تكلفة حقوق المساهمين، ${Y[L]}`), "")
    : card(id, T(S.co_titles[id]), hasV(I[k]) && k !== "np" ? MANY ? tr(`Industry: ${FMT[fmtOf(k)](I[k][L])}.`, `القطاع: ${FMT[fmtOf(k)](I[k][L])}.`) : tr("Dashed line is the industry.", "الخط المتقطع هو القطاع.") : k === "np" ? amounts + "." : "");
  function fmtOf(k) { return { pb: "x2", np: "mon", nde: "pct0", solv: "pct0" }[k] || "pct"; }
  if (SOLO) document.querySelectorAll(".tiers").forEach(n => n.remove());
  $("app").innerHTML = `
  <section class="part" id="industry">
    <div class="parth"><div>${head1}</div></div>
    <div class="kpis" id="ind-kpis"></div>
    ${secs.map(([h, ks]) => (h ? `<h3 class="subh">${T(h)}</h3>` : "") + `<div class="grid"${h ? ' style="margin-top:14px"' : ""}>${grid(ks.map(k => cardOf(k, I, k)))}</div>`).join("")}
    <p class="know" id="know"></p>
    <div class="takes" id="takes"></div>
  </section>` + (SOLO ? "" : `
  <section class="part" id="compare">
    <div class="parth"><div>${part(2)}<h2>${tr("Side by side, <em>who leads on what</em>", "جنباً إلى جنب، <em>من يتقدم وفي ماذا</em>")}</h2>
      <p>${tr(`The same measures for each company, FY${Y[L]} first.`, `المقاييس نفسها لكل شركة، وعام ${Y[L]} أولاً.`)}${outTxt}</p></div>
      ${MANY ? "" : `<div class="legend" style="margin:0">${CO.map(c => `<span><i style="background:${c.c}"></i>${c.star}</span>`).join("")}</div>`}</div>
    <div class="board" id="board"></div>
    <div class="grid" style="margin-top:14px">${BIG ? above(p2.map(p2card)) : grid(p2.map(p2card))}</div>
  </section>
  <section class="part" id="company">
    <div class="parth"><div>${part(3)}<h2>${tr("One company, ", "شركة واحدة، ")}<em>${S.history ? tr("year by year", "عاماً بعد عام") : tr(num(Y.length) + " years", yearsAr(Y.length))}</em></h2>
      <p>${tr("Pick a company. Every chart below redraws for it.", "اختر شركة، وستُرسم كل الرسوم أدناه من جديد لها.")}</p></div></div>
    <div class="cotabs" role="tablist" id="cotabs"></div>
    <div id="cobody"></div>
  </section>`);
  fill($("app"));

  // ---- tiles ----
  function kpis(host, key, e, color) {
    const n = (e.Y || Y).length - 1, p = n - 1, b = S.base[key] || {}, over = (b.breaks || []).includes((e.Y || Y)[n]);
    const few = v => { const k = Math.round(Math.abs(v)); return k % 100 >= 3 && k % 100 <= 10 ? "ملايين" : "مليون"; };
    host.innerHTML = S.kpi.filter(([, k]) => e[k] && e[k][n] != null).map(([l, k, f, how]) => {
      const v = e[k][n], q = e[k][p];
      const [a, u] = f === "mon" ? [F.amt(v), tr(`${CU.code} ${MM ? "M" : "B"}`, `${MM ? (Math.abs(v) >= 100 ? few(v) : "مليون") : "مليار"} ${CU.ar}`)] : [F.n(v * 100), "%"];
      const dv = how === "g" ? e.g[n] : how === "chg" ? (q > 0 && v >= 0 ? v / q - 1 : null) : how === "spread" ? (e.coe[n] == null ? null : v - e.coe[n]) : q == null || over && b.all ? null : v - q;
      const good = dv == null || Math.abs(dv) < 0.0005 ? "flat" : dv * (how === -1 ? -1 : 1) > 0 ? "up" : "dn";
      const txt = dv == null ? (how === "spread" ? tr("no cost estimate", "لا تقدير للتكلفة") : tr("n/m", "لا ينطبق")) : how === "g" || how === "chg" ? F.spct(dv) : how === "spread" ? `${F.pts(dv)} <span>${dv < 0 ? tr("against its cost", "مقابل تكلفته") : tr("over its cost", "فوق تكلفته")}</span>` : F.pts(dv);
      return `<div class="kpi"${color ? ` style="border-top-color:${color}"` : ""}><div class="l">${T(l)}</div><div class="v${u.length > 14 ? " long" : ""}">${a}<small>${u}</small></div><div class="d ${good}">${txt}</div></div>`;
    }).join("");
  }
  kpis($("ind-kpis"), "industry", I);
  secs.forEach(([, ks]) => ks.forEach(k => draw(k, "industry", k, I, IND)));

  const cnt = S.know.length;
  $("know").innerHTML = `<b>${tr(num(cnt)[0].toUpperCase() + num(cnt).slice(1) + (cnt > 1 ? " things" : " thing") + " to know first.", ["", "أمر واحد ينبغي معرفته", "أمران ينبغي معرفتهما", "ثلاثة أمور ينبغي معرفتها", "أربعة أمور ينبغي معرفتها", "خمسة أمور ينبغي معرفتها", "ستة أمور ينبغي معرفتها", "سبعة أمور ينبغي معرفتها", "ثمانية أمور ينبغي معرفتها", "تسعة أمور ينبغي معرفتها", "عشرة أمور ينبغي معرفتها"][cnt] + " أولاً.")}</b> ${S.know.map(T).join(" ")}`;
  const tk = [];
  S.takes.forEach(([k, dir, up, dn]) => {
    if (k === "roe-coe") {
      const d = I.roe[L] - I.coe[L];
      if (I.coe[L] != null && Math.abs(d) >= 0.0005) tk.push([d > 0, T(d > 0 ? up : dn), tr(`Return on equity of ${F.pct(I.roe[L])} against a cost of ${F.pct(I.coe[L])}, ${F.pts(d)}.`, `عائد على حقوق المساهمين قدره ${F.pct(I.roe[L])} مقابل تكلفة قدرها ${F.pct(I.coe[L])}، بفارق ${F.pts(d)}.`)]);
      return;
    }
    const a = I[k][L], b = I[k][L - 1];
    if (a == null || b == null || F.pct(a) === F.pct(b)) return;
    const good = (a - b) * dir > 0;
    tk.push([good, T(good ? up : dn), tr(`${F.pct(a)} in ${Y[L]}, against ${F.pct(b)} the year before.`, `${F.pct(a)} في ${Y[L]}، مقابل ${F.pct(b)} في العام السابق.`)]);
  });
  $("takes").innerHTML = [...tk.filter(t => t[0]).slice(0, 3), ...tk.filter(t => !t[0]).slice(0, 3)].map(([g, h, p]) => `<div class="take ${g ? "" : "bad"}"><h4>${h}</h4><p>${p}</p></div>`).join("");
  if (SOLO) { window.Parts.start(); return; }

  // ================= PART 2 =================
  const TOP = 5, MORE = [tr(`Show all ${CO.length}`, `عرض كل الشركات (${CO.length})`), tr(`Show top ${TOP}`, `عرض أعلى ${TOP} فقط`)];
  $("board").innerHTML = S.board.map(([h, k, f]) => {
    const v = CO.map(c => E[c.key][k] ? E[c.key][k][L] : null), mx = Math.max(...v.map(q => Math.abs(q || 0))) || 1, order = CO.map((_, i) => i);
    if (BIG) order.sort((p, q) => (v[q] == null ? -Infinity : v[q]) - (v[p] == null ? -Infinity : v[p]) || p - q);
    const txt = q => f === "mon" ? tr(CU.code + " ", "") + F.sar(q) : FMT[f](q);
    return `<div class="mini"><h4>${T(h)}${f === "mon" && AR ? "، " + CU.in_ar : ""}</h4>` + order.map((i, n) => `<div class="row${BIG && n >= TOP ? " rest" : ""}"${BIG && n >= TOP ? " hidden" : ""}><span class="nm">${CO[i].star}</span><span class="bar"><i style="width:${v[i] == null ? 0 : Math.max(2, Math.abs(v[i]) / mx * 100)}%;background:${v[i] < 0 ? "var(--neg)" : CO[i].c}"></i></span><b>${v[i] == null ? tr("n/a", "غير متاح") : txt(v[i])}</b></div>`).join("")
      + (BIG ? `<button type="button" class="more" aria-expanded="false">${MORE[0]}</button>` : "") + `</div>`;
  }).join("");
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
  const ranked = (id, f, get) => {
    C.rank("#c-" + id, { fmt: f, year: Y[L], items: CO.map(c => { const a = get(c); return a && a[L] != null && { name: c.star, color: c.c, v: a[L], was: firstOf(a) < L ? a[firstOf(a)] : null, wasYear: Y[firstOf(a)] }; }).filter(Boolean) });
    legend(id, [[CO[0].c, String(Y[L])], ["var(--ink-2)", tr("First year shown", "أول عام معروض"), "tri"]]);
  };
  const best = (k, f) => {
    const r = CO.filter(c => E[c.key][k] && E[c.key][k][L] != null).sort((p, q) => E[q.key][k][L] - E[p.key][k][L]), a = r[0], z = r[r.length - 1];
    return tr(`Highest: ${a.name}, <b>${FMT[f](E[a.key][k][L])}</b>. Lowest: ${z.name}, ${FMT[f](E[z.key][k][L])}.`, `الأعلى: ${a.name}، <b>${FMT[f](E[a.key][k][L])}</b>. الأدنى: ${z.name}، ${FMT[f](E[z.key][k][L])}.`);
  };
  const bk = (S.base.industry || {}).all ? S.base.industry.breaks || [] : [];      // a company that became another one
  p2.forEach(([id, k]) => {
    if (id === "share") {
      const sh = c => Y.map((y, i) => inT(c, y) && E[c.key].revenue[i] != null && I.revenue[i] > 0 ? E[c.key].revenue[i] / I.revenue[i] : null), mem = CO.filter(c => inT(c));
      const top = mem.reduce((a, c) => sh(c)[L] > sh(a)[L] ? c : a);
      $("f-share").innerHTML = tr(`${top.name} had <b>${F.pct(sh(top)[L], 0)}</b> of it in ${Y[L]}.`, `حصة ${top.name} في ${Y[L]}: <b>${F.pct(sh(top)[L], 0)}</b>.`);
      if (MANY) { C.rank("#c-share", { fmt: F.pct, year: Y[L], items: mem.map(c => { const a = sh(c); return { name: c.name, color: c.c, v: a[L], was: a[firstOf(a)], wasYear: Y[firstOf(a)] }; }) }); legend("share", [[CO[0].c, String(Y[L])], ["var(--ink-2)", tr("First year shown", "أول عام معروض"), "tri"]]); }
      else { const ix = Y.map((_, i) => i).filter(i => mem.every(c => sh(c)[i] >= 0 && sh(c)[i] != null)); C.stack("#c-share", { years: ix.map(i => Y[i]), percent: true, breaks: bk, series: mem.map(c => ({ name: c.name, color: c.c, values: ix.map(i => E[c.key].revenue[i]) })), label: (v, s) => F.n(s * 100, 0), tip: (v, s) => F.pct(s) + " · " + money(v) }); legend("share", mem.map(c => [c.c, c.name])); }
      return;
    }
    if (id === "db") {
      const it = CO.filter(c => E[c.key].roe[L] != null), ok = it.filter(c => E[c.key].coe[L] != null), n = ok.filter(c => E[c.key].roe[L] > E[c.key].coe[L]).length;
      C.dumbbell("#c-db", { aName: tr("Return on equity", "العائد"), bName: tr("Cost of equity", "التكلفة"), items: it.map(c => ({ name: c.star, color: c.c, a: E[c.key].roe[L], b: E[c.key].coe[L] })) });
      $("f-db").innerHTML = tr(`<b>${n} of ${ok.length}</b> earned more than their shareholders require.`, `عدد الشركات التي تجاوز عائدها التكلفة: <b>${n} من ${ok.length}</b>.`);
      legend("db", [[MANY ? CO[0].c : "#8a9da1", tr("Return on equity", "العائد على حقوق المساهمين")], ["var(--ink-2)", tr("Cost of equity", "تكلفة حقوق المساهمين")]]);
      return;
    }
    const f = fmtOf(k);
    $("f-" + id).innerHTML = best(k, f);
    if (MANY) ranked(id, f === "mon" ? F.amt : FMT[f], c => E[c.key][k]);
    else if (k === "np") { C.grouped("#c-" + id, { years: Y, breaks: bk, fmt: money, label: F.amt, labelLast: true, series: CO.map(c => ({ name: c.name, color: c.c, values: E[c.key][k] })) }); legend(id, CO.map(c => [c.c, c.star])); }
    else {
      const ix = Y.map((_, i) => i).filter(i => i >= Math.min(...CO.filter(c => hasV(E[c.key][k])).map(c => firstOf(E[c.key][k])))), all = CO.filter(c => hasV(E[c.key][k]));
      C.lines("#c-" + id, { years: ix.map(i => Y[i]), breaks: bk, fmt: FMT[f], axisFmt: f === "x2" ? F.x : F.pct0, endLabels: false, dots: true, min: Math.min(0, ...all.flatMap(c => E[c.key][k]).filter(v => v != null)),
        series: [...all.map(c => ({ name: c.star, color: c.c, values: ix.map(i => E[c.key][k][i]), width: 2.5 })), ...(hasV(I[k]) ? [{ name: tr("Industry", "القطاع"), color: "#6f878c", values: ix.map(i => I[k][i]), dash: "5 4", width: 2 }] : [])] });
      legend(id, all.map(c => [c.c, c.star]));
    }
  });

  // ================= PART 3 =================
  const tabs = $("cotabs"), body = $("cobody"), store = $("says");
  tabs.innerHTML = CO.map(c => `<button class="cotab" role="tab" data-k="${c.key}" style="--c:${c.c}"><span class="dot" style="background:${c.c}"></span>${c.name}</button>`).join("");
  function company(key) {
    says.filter(n => n.dataset.co).forEach(n => store.appendChild(n));
    const c = CO.find(x => x.key === key), h = S.history && S.history[key], e = h ? { ...h.e, Y: h.years } : E[key], t = { soft: c.soft, line: c.c, dk: c.deep }, n = (e.Y || Y).length - 1;
    const ks = S.p3.filter(k => live(e, S.charts[k]));
    $("company").style.setProperty("--c", c.c);
    body.innerHTML = `<div class="cohead"><div><h3>${c.full}</h3><div class="meta"><b>${c.ticker}</b>${c.listed ? ` · ${tr("Listed", "أُدرجت في")} ${c.listed}` : ""} · ` +
      (inT(c) ? `${F.pct(e.revenue[n] / I.revenue[L], 0)} ${tr(`of the industry's ${S.rev_name[0]}`, `من ${S.rev_name[1]} للقطاع`)}` : tr(`not in the FY${Y[L]} industry total`, `خارج مجموع القطاع لعام ${Y[L]}`)) +
      (e.mcap[n] != null ? ` · ${tr("market value", "القيمة السوقية")} ${money(e.mcap[n])}` : "") + `</div></div></div>
      <div class="kpis" id="co-kpis"></div><div class="grid">${grid(ks.map(k => cardOf("c" + k, e, k)), key)}</div>`;
    fill(body, key);
    kpis($("co-kpis"), key, e, c.c);
    ks.forEach(k => draw("c" + k, key, k, e, t));
  }
  window.Parts.picker(tabs, CO.map(c => c.key), company);
  window.Parts.start();
})();
