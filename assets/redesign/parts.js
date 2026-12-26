/* What every industry page shares outside its charts: the three parts shown
   one at a time, the company picker's keyboard, and the language switch. */
(function () {
  const AR = document.documentElement.lang === "ar";

  // The company picker. pick(key) draws one company. Arrow keys move between
  // companies, following the reading direction.
  function picker(tabs, keys, draw) {
    const pick = key => {
      tabs.querySelectorAll(".cotab").forEach(x => {
        x.setAttribute("aria-selected", x.dataset.k === key);
        x.tabIndex = x.dataset.k === key ? 0 : -1;
      });
      draw(key);
    };
    tabs.addEventListener("keydown", ev => {
      const all = [...tabs.querySelectorAll(".cotab")], i = all.indexOf(document.activeElement);
      const step = { ArrowRight: AR ? -1 : 1, ArrowLeft: AR ? 1 : -1 }[ev.key];
      if (!step || i < 0) return;
      ev.preventDefault();
      const b = all[(i + step + all.length) % all.length];
      b.click(); b.focus();
    });
    tabs.addEventListener("click", ev => {
      const b = ev.target.closest(".cotab");
      if (!b) return;
      pick(b.dataset.k);
      history.replaceState(null, "", "#company-" + b.dataset.k);
    });
    const fromHash = (location.hash.match(/^#company-([\w-]+)/) || [])[1];
    pick(keys.includes(fromHash) ? fromHash : keys[0]);
  }

  // The three parts behave as pages: one shows at a time, and the address and
  // the back button follow. All three stay in the HTML for search engines.
  // Call this last: parts are hidden only after every chart has drawn at its
  // real width.
  function start() {
    const tierLinks = [...document.querySelectorAll(".tier")];
    const parts = ["industry", "compare", "company"].map(id => document.getElementById(id)).filter(Boolean);
    const tabs = document.getElementById("cotabs");
    if (parts.length > 1) {
      const partOf = hash => Math.max(0, parts.findIndex(p => hash === "#" + p.id || hash.startsWith("#" + p.id + "-")));
      const show = n => {
        parts.forEach((p, i) => { p.hidden = i !== n; });
        tierLinks.forEach((a, i) => {
          a.classList.toggle("on", i === n);
          if (i === n) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
        });
        window.dispatchEvent(new Event("resize"));   // redraws charts if the window changed size while hidden
      };
      // A new part starts at its beginning: never further down than the tab bar.
      const toStart = () => {
        const top = document.querySelector(".hero").getBoundingClientRect().bottom + window.scrollY + 24;
        if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
      };
      tierLinks.forEach((a, i) => a.addEventListener("click", ev => {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        ev.preventDefault();
        if (parts[i].hidden) history.pushState(null, "", a.getAttribute("href"));
        show(i);
        toStart();
      }));
      window.addEventListener("popstate", () => {
        show(partOf(location.hash));
        const k = (location.hash.match(/^#company-([\w-]+)/) || [])[1];
        const b = k && tabs && tabs.querySelector(`[data-k="${k}"][aria-selected="false"]`);
        if (b) b.click();
        toStart();
      });
      show(partOf(location.hash));
    }
    // The language switch keeps the reader on the same part and company.
    const lang = document.querySelector(".lang");
    if (lang) lang.addEventListener("click", () => { lang.href = lang.getAttribute("href").split("#")[0] + location.hash; });
  }

  window.Parts = { picker, start };
})();
