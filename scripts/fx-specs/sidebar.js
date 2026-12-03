/* Presentation sidebar + prev/next pager (portfolio build of the FX suite). */
(function () {
  "use strict";
  const isEn = document.documentElement.lang === "en";
  const t = (en, zh) => (isEn ? en : zh);
  const base = (isEn ? "" : "/zh") + "/fx-quant-trading-details/";
  const caseStudy = (isEn ? "" : "/zh") + "/projects/fx-quant-trading/";
  const current = (window.location.pathname.match(/fx-quant-trading-details\/([a-z0-9_]+)/) || [])[1] || "overview";
  const chapters = [
    { slug: "overview", label: t("Home · Problem & system", "首页 · 问题与系统结构") },
    { slug: "data", label: t("1 · Data & factors", "1 · 数据与因子") },
    { slug: "model", label: t("2 · Forecast model", "2 · 预测模型") },
    { slug: "state_risk", label: t("3 · Confidence & risk (Kalman · GARCH)", "3 · 可信度与风险（Kalman · GARCH）") },
    { slug: "strategy", label: t("4 · Trading & risk control", "4 · 交易与风控") }
  ];
  const href = c => base + c.slug + "/";

  const sidebarHtml = `
    <div class="sb-head">
      <span class="sb-brand">${t("FX Quant Trading", "外汇量化交易")}</span>
      <button type="button" class="sb-close" id="suiteSbClose">${t("Hide ✕", "收起 ✕")}</button>
    </div>
    <a class="sb-home-btn" data-href="${caseStudy}">${t("← Case study", "← 返回项目页")}</a>
    <div class="sb-section-lbl">${t("Chapters", "章节")}</div>
    <ul class="sb-portals">
      ${chapters.map(c => `<li><a data-href="${href(c)}" class="${c.slug === current ? "sb-portal-active" : ""}">${c.label}</a></li>`).join("")}
    </ul>`;

  function pagerHtml() {
    const idx = chapters.findIndex(c => c.slug === current);
    if (idx < 0) return "";
    const prev = chapters[idx - 1];
    const next = chapters[idx + 1];
    return `<nav class="suite-pager" aria-label="${t("Chapter navigation", "章节导航")}">
      ${prev ? `<a class="pg-prev" data-href="${href(prev)}"><small>${t("Previous", "上一章")}</small>← ${prev.label}</a>` : "<span></span>"}
      ${next ? `<a class="pg-next" data-href="${href(next)}"><small>${t("Next", "下一章")}</small>${next.label} →</a>` : "<span></span>"}
    </nav>`;
  }

  function mountSidebar() {
    if (document.getElementById("suiteShell")) return;
    const shell = document.createElement("div");
    shell.className = "suite-shell";
    shell.id = "suiteShell";
    const aside = document.createElement("aside");
    aside.className = "suite-sidebar";
    aside.id = "suiteSidebar";
    aside.innerHTML = sidebarHtml;
    const main = document.createElement("div");
    main.className = "suite-main";
    while (document.body.firstChild) main.appendChild(document.body.firstChild);
    const pager = pagerHtml();
    if (pager) (main.querySelector(".wrap") || main).insertAdjacentHTML("beforeend", pager);

    const inlineToggle = main.querySelector("#sidebarToggle");
    let fab = null;
    if (!inlineToggle) {
      fab = document.createElement("button");
      fab.type = "button";
      fab.className = "suite-sb-fab";
      fab.id = "suiteSbFab";
      fab.textContent = t("☰ Menu", "☰ 导航");
      document.body.appendChild(fab);
    }
    shell.appendChild(aside);
    shell.appendChild(main);
    document.body.appendChild(shell);
    // links are built with data-href so the static link checker does not parse template strings
    shell.querySelectorAll("a[data-href]").forEach(a => a.setAttribute("href", a.getAttribute("data-href")));

    function setCollapsed(collapsed) {
      document.body.classList.toggle("suite-sb-collapsed", collapsed);
      if (inlineToggle) inlineToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }
    const closeBtn = document.getElementById("suiteSbClose");
    if (closeBtn) closeBtn.addEventListener("click", () => setCollapsed(true));
    if (fab) fab.addEventListener("click", () => setCollapsed(false));
    if (inlineToggle) inlineToggle.addEventListener("click", () => setCollapsed(!document.body.classList.contains("suite-sb-collapsed")));
    setCollapsed(true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountSidebar);
  else mountSidebar();
})();
