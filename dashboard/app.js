const perspectiveLabels = {
  composite: uiText("综合", "Overall"),
  buffett_munger: uiText("巴菲特", "Buffett"),
  bogle: uiText("博格", "Bogle"),
  peter_lynch: uiText("林奇", "Lynch"),
  howard_marks: uiText("马克斯", "Marks"),
  tech_growth_risk: uiText("科技成长", "Tech growth")
};

const perspectiveHelp = {
  composite: uiText("综合视角：平衡估值、质量、风险、动量、AI 暴露和你的学习池适配度。", "Balances value, quality, risk, momentum, AI exposure and portfolio fit."),
  buffett_munger: uiText("巴菲特/芒格：重视看得懂的生意、护城河、现金流、长期确定性和安全边际。", "Buffett and Munger: understandable businesses, moats, cash flow, predictability and a margin of safety."),
  bogle: uiText("博格：重视低成本、宽基分散、少决策、少交易，通常更偏向 ETF。", "Bogle: low costs, broad diversification and less trading, generally through ETFs."),
  peter_lynch: uiText("彼得·林奇：看得懂的成长、真实业务变化、增长与估值是否匹配。", "Lynch: understandable growth, business changes and valuation relative to growth."),
  howard_marks: uiText("霍华德·马克斯：重视周期、下行风险、市场情绪和避免乐观预期过度透支。", "Marks: market cycles, downside risk and sentiment without overpaying for optimism."),
  tech_growth_risk: uiText("科技成长：关注 AI/云/芯片/软件平台机会，同时用估值和风险约束仓位。", "Tech growth: AI, cloud, chips and software platforms, with position sizes constrained by valuation and risk.")
};

const actionLabels = {
  "Continue observing": uiText("继续观察", "Continue observing"),
  "Not attractive for now": uiText("暂不具吸引力", "Not attractive for now"),
  "Cash management candidate": uiText("现金管理候选", "Cash management candidate"),
  "Core candidate": uiText("核心仓候选", "Core candidate"),
  "Consider small position": uiText("可考虑小仓位", "Consider a small position")
};

let latest = null;
let scores = null;
let rankings = null;
let research = null;
let config = null;
let expertHoldings = null;
let valuationData = null;
let thesisData = null;
let earningsCalendar = null;
let competitiveData = null;
let secFilingsJSON = null;
let activeView = "stocks";
let activePerspective = "composite";
let activeSymbol = "VTI";
let activeRange = "3M";
let activeExpert = 0;

const assetBase = location.pathname.includes("/dashboard/") ? "../" : "./";

const translateAction = (value) => actionLabels[value] || value || uiText("继续观察", "Continue observing");
const fmtNum = (value, digits = 1) => typeof value === "number" ? value.toFixed(digits) : "n/a";
const fmtPrice = (value) => typeof value === "number" ? `$${value.toFixed(2)}` : "n/a";
const fmtPctText = (value, digits = 1) => typeof value === "number" ? `${value > 0 ? "+" : ""}${value.toFixed(digits)}%` : "n/a";
const pctClass = (value) => typeof value === "number" && value > 0 ? "up" : typeof value === "number" && value < 0 ? "down" : "neutral";

async function loadData() {
  const [latestRes, scoresRes, rankingsRes, researchRes, configRes, expertRes, valuationRes, thesisRes, earningsRes, competitiveRes, secFilingsRes] = await Promise.all([
    fetch(`${assetBase}data/latest.json?ts=${Date.now()}`),
    fetch(`${assetBase}data/scores.json?ts=${Date.now()}`),
    fetch(`${assetBase}data/rankings.json?ts=${Date.now()}`),
    fetch(`${assetBase}data/company_research.json?ts=${Date.now()}`),
    fetch(`${assetBase}config/watchlist.json?ts=${Date.now()}`),
    fetch(`${assetBase}data/expert-holdings.json?ts=${Date.now()}`).catch(() => null),
    fetch(`${assetBase}data/valuation-comps.json?ts=${Date.now()}`).catch(() => null),
    fetch(`${assetBase}data/thesis-tracker.json?ts=${Date.now()}`).catch(() => null),
    fetch(`${assetBase}data/earnings-calendar.json?ts=${Date.now()}`).catch(() => null),
    fetch(`${assetBase}data/competitive-analysis.json?ts=${Date.now()}`).catch(() => null),
    fetch(`${assetBase}data/sec-filings.json?ts=${Date.now()}`).catch(() => null)
  ]);
  latest = await latestRes.json();
  scores = await scoresRes.json();
  rankings = await rankingsRes.json();
  research = await researchRes.json();
  config = await configRes.json();
  if (expertRes && expertRes.ok) expertHoldings = await expertRes.json();
  if (valuationRes && valuationRes.ok) valuationData = await valuationRes.json();
  if (thesisRes && thesisRes.ok) thesisData = await thesisRes.json();
  if (earningsRes && earningsRes.ok) earningsCalendar = await earningsRes.json();
  if (competitiveRes && competitiveRes.ok) competitiveData = await competitiveRes.json();
  if (secFilingsRes && secFilingsRes.ok) secFilingsJSON = await secFilingsRes.json();
  if (!latest.securities[activeSymbol]) activeSymbol = Object.keys(latest.securities)[0];
  render();
}

function render() {
  document.getElementById("updatedAt").textContent = new Date(latest.generatedAt).toLocaleString(dashboardLanguage);
  renderPrimaryTabs();
  renderPerspectiveTabs();
  renderStockList();
  renderStockDetail(activeSymbol);
  renderExperts();
  renderValuation();
  renderThesis();
}

function renderPrimaryTabs() {
  document.querySelectorAll(".primary-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === activeView);
    button.onclick = () => {
      activeView = button.dataset.view;
      document.querySelectorAll(".primary-tab").forEach((item) => item.classList.toggle("active", item.dataset.view === activeView));
      document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `${activeView}View`));
    };
  });
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `${activeView}View`));
}

function renderPerspectiveTabs() {
  const container = document.getElementById("perspectiveTabs");
  container.innerHTML = "";
  Object.entries(perspectiveLabels).forEach(([key, label]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.className = key === activePerspective ? "active" : "";
    btn.addEventListener("mouseenter", () => setPerspectiveHelp(key));
    btn.addEventListener("focus", () => setPerspectiveHelp(key));
    btn.addEventListener("mouseleave", () => setPerspectiveHelp(activePerspective));
    btn.addEventListener("click", () => {
      activePerspective = key;
      renderPerspectiveTabs();
      renderStockList();
      renderStockDetail(activeSymbol);
    });
    container.appendChild(btn);
  });
  setPerspectiveHelp(activePerspective);
}

function setPerspectiveHelp(key) {
  document.getElementById("perspectiveHelp").textContent = perspectiveHelp[key] || "";
}

function sortedSecurities() {
  return Object.values(latest.securities).sort((a, b) => {
    const aScore = a.scores.perspectives[activePerspective] ?? 0;
    const bScore = b.scores.perspectives[activePerspective] ?? 0;
    return bScore - aScore;
  }).slice(0, 20);
}

const dynamicStocks = {}; // symbol -> { symbol, name, price, change, type }

function renderStockList() {
  const container = document.getElementById("stockList");
  const watchlistHtml = sortedSecurities().map((item, index) => {
    const score = item.scores.perspectives[activePerspective];
    const day = item.quote.regularMarketChangePercent;
    return `
      <button class="stock-row ${item.symbol === activeSymbol ? "selected" : ""}" data-symbol="${item.symbol}" type="button">
        <span class="rank">${index + 1}</span>
        <span>
          <span class="ticker">${item.symbol}</span>
          <span class="subline">${item.type === "ETF" ? "ETF" : uiText("股票", "Stock")} · ${fmtPrice(item.quote.regularMarketPrice)} · <span class="${pctClass(day)}">${fmtPctText(day, 2)}</span></span>
          <span class="subline">${translateAction(item.scores.action.label)}</span>
        </span>
        <span class="score-pill">${fmtNum(score, 1)}</span>
      </button>
    `;
  }).join("");

  const dynamicHtml = Object.values(dynamicStocks).map(ds => {
    return `
      <button class="stock-row ${ds.symbol === activeSymbol ? "selected" : ""}" data-symbol="${ds.symbol}" type="button">
        <span class="rank">+</span>
        <span>
          <span class="ticker">${ds.symbol}</span>
          <span class="subline">${ds.type || uiText("股票", "Stock")} · ${fmtPrice(ds.price)} · <span class="${pctClass(ds.change)}">${fmtPctText(ds.change, 2)}</span></span>
          <span class="subline">${ds.name || ''}</span>
        </span>
        <span class="remove-dynamic" data-remove="${ds.symbol}" title="${uiText("移除", "Remove")}">✕</span>
      </button>
    `;
  }).join("");

  container.innerHTML = watchlistHtml + dynamicHtml;
  container.querySelectorAll(".stock-row").forEach((row) => {
    row.addEventListener("click", (e) => {
      if (e.target.closest('.remove-dynamic')) return;
      activeSymbol = row.dataset.symbol;
      renderStockList();
      renderStockDetail(activeSymbol);
    });
  });
  container.querySelectorAll(".remove-dynamic").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const sym = btn.dataset.remove;
      delete dynamicStocks[sym];
      delete latest.securities[sym];
      if (activeSymbol === sym) activeSymbol = Object.keys(latest.securities)[0];
      renderStockList();
      renderStockDetail(activeSymbol);
    });
  });
}

async function addDynamicStock(symbol) {
  symbol = symbol.toUpperCase().trim();
  if (!symbol || latest.securities[symbol] || dynamicStocks[symbol]) return;
  const btn = document.getElementById('addStockBtn');
  const input = document.getElementById('addStockInput');
  btn.disabled = true;
  btn.textContent = '...';
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=5d`);
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    const meta = data.chart.result[0].meta;
    const price = meta.regularMarketPrice;
    const prevClose = meta.chartPreviousClose || meta.previousClose;
    const changePct = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;
    const isETF = (meta.instrumentType === 'ETF' || meta.quoteType === 'ETF');
    dynamicStocks[symbol] = { symbol, name: meta.shortName || meta.longName || symbol, price, change: changePct, type: isETF ? 'ETF' : uiText("股票", "Stock") };
    // Also inject into latest.securities so detail panel can show something
    latest.securities[symbol] = {
      symbol,
      type: isETF ? 'ETF' : 'Stock',
      theme: dynamicStocks[symbol].name,
      quote: {
        regularMarketPrice: price,
        regularMarketChangePercent: changePct,
        longName: meta.longName || '',
        shortName: meta.shortName || '',
      },
      scores: { perspectives: {}, action: { label: uiText("动态添加", "Added manually") } },
      _dynamic: true
    };
    activeSymbol = symbol;
    renderStockList();
    renderStockDetail(symbol);
    input.value = '';
  } catch (err) {
    alert(uiText(`找不到 ${symbol}，请检查代码是否正确`, `Could not find ${symbol}. Check the ticker and try again.`));
  } finally {
    btn.disabled = false;
    btn.textContent = '+';
  }
}

// Wire up add stock UI
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('addStockInput');
  const btn = document.getElementById('addStockBtn');
  if (input && btn) {
    btn.addEventListener('click', () => addDynamicStock(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') addDynamicStock(input.value); });
  }
});

function renderStockDetail(symbol) {
  const item = latest.securities[symbol];
  const researchItem = research.items[symbol] || {};
  if (!item) return;
  document.getElementById("selectedType").textContent = item.type === "ETF" ? "ETF" : uiText("股票", "Stock");
  document.getElementById("selectedSymbol").textContent = `${symbol} ${item.quote.longName || item.quote.shortName || ""}`;
  document.getElementById("selectedTheme").textContent = item.theme || researchItem.businessModel || "";
  document.getElementById("selectedPrice").textContent = fmtPrice(item.quote.regularMarketPrice);
  const day = item.quote.regularMarketChangePercent;
  const dayEl = document.getElementById("selectedDay");
  dayEl.textContent = fmtPctText(day, 2);
  dayEl.className = pctClass(day);
  document.getElementById("selectedScore").textContent = `${perspectiveLabels[activePerspective]} ${fmtNum(item.scores.perspectives[activePerspective], 1)}`;
  renderChart(item);
  renderFundamentals(item, researchItem);
  renderJudgments(item, researchItem);
  renderDurability(item, researchItem);
  renderPriceReasonableness(item, researchItem);
  renderPerspectiveDetail(item, researchItem);
  renderSymbolExpertFootprints(symbol);
  renderStockEarnings(symbol);
  renderStockCompetitive(symbol);
  renderStockCrossAnalysis(symbol);
  renderRangeTabs();
}

function renderRangeTabs() {
  document.querySelectorAll("#rangeTabs button").forEach((button) => {
    button.classList.toggle("active", button.dataset.range === activeRange);
    button.onclick = () => {
      activeRange = button.dataset.range;
      renderRangeTabs();
      renderChart(latest.securities[activeSymbol]);
    };
  });
}

let tvChartInstance = null;
let tvSeries = null;

function renderChart(item) {
  const container = document.getElementById("tvChart");
  const history = item.metrics.history || [];
  const rangeCount = { "1M": 22, "3M": 63, "6M": 126, "1Y": 252 }[activeRange] || 63;
  const rows = history.slice(-rangeCount);

  if (rows.length < 2) {
    container.innerHTML = `<div style="padding:40px;color:#999">${uiText("暂无足够价格数据", "Not enough price history")}</div>`;
    return;
  }

  const closes = rows.map(r => r.close);
  const startPrice = closes[0];
  const endPrice = closes[closes.length - 1];
  const isUp = endPrice >= startPrice;
  const lineColor = isUp ? "#008a05" : "#222222";
  const topColor = isUp ? "rgba(0,138,5,0.15)" : "rgba(34,34,34,0.1)";
  const bottomColor = isUp ? "rgba(0,138,5,0.02)" : "rgba(34,34,34,0.02)";

  if (tvChartInstance) {
    tvChartInstance.remove();
    tvChartInstance = null;
    tvSeries = null;
  }

  tvChartInstance = LightweightCharts.createChart(container, {
    localization: { locale: dashboardLanguage },
    width: container.clientWidth,
    height: 400,
    layout: {
      background: { type: "solid", color: "#fbfcfb" },
      textColor: "#65706b",
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 12,
    },
    grid: {
      vertLines: { color: "#f0f2f0" },
      horzLines: { color: "#f0f2f0" },
    },
    crosshair: {
      mode: LightweightCharts.CrosshairMode.Magnet,
      vertLine: {
        color: lineColor,
        width: 1,
        style: LightweightCharts.LineStyle.Dashed,
        labelBackgroundColor: lineColor,
      },
      horzLine: {
        color: "#999",
        width: 1,
        style: LightweightCharts.LineStyle.Dashed,
        labelBackgroundColor: "#555",
      },
    },
    rightPriceScale: { borderColor: "#e8ebe9" },
    timeScale: { borderColor: "#e8ebe9", timeVisible: false },
    handleScroll: true,
    handleScale: true,
  });

  tvSeries = tvChartInstance.addSeries(LightweightCharts.AreaSeries, {
    lineColor: lineColor,
    lineWidth: 2,
    topColor: topColor,
    bottomColor: bottomColor,
    crosshairMarkerVisible: true,
    crosshairMarkerRadius: 5,
    crosshairMarkerBorderColor: "#fff",
    crosshairMarkerBorderWidth: 2,
    crosshairMarkerBackgroundColor: lineColor,
    priceFormat: { type: "price", precision: 2, minMove: 0.01 },
  });

  const data = rows.map(r => ({ time: r.date, value: r.close }));
  tvSeries.setData(data);
  tvChartInstance.timeScale().fitContent();

  const ro = new ResizeObserver(() => {
    if (tvChartInstance) tvChartInstance.applyOptions({ width: container.clientWidth });
  });
  ro.observe(container);
}

function renderFundamentals(item, researchItem) {
  const f = researchItem.financials || {};
  const latestFund = f.latest || {};
  const q = item.quote || {};
  const rows = item.type === "ETF" ? [
    [uiText("统计口径", "Reporting period"), f.period?.basis || uiText("最近交易数据", "Latest trading data")],
    [uiText("角色", "Role"), researchItem.businessModel || item.theme],
    [uiText("费率", "Expense ratio"), typeof item.expenseRatio === "number" ? `${item.expenseRatio}%` : "n/a"],
    [uiText("1月表现", "1-month return"), fmtPctText(item.metrics.return1mPct)],
    [uiText("3月表现", "3-month return"), fmtPctText(item.metrics.return3mPct)],
    [uiText("1年表现", "1-year return"), fmtPctText(item.metrics.return1yPct)],
    [uiText("波动率", "Volatility"), fmtPctText(item.metrics.volatilityPct)],
    [uiText("最大回撤", "Maximum drawdown"), fmtPctText(item.metrics.maxDrawdownPct)],
    [uiText("行动建议", "Suggested action"), translateAction(item.scores.action.label)]
  ] : [
    [uiText("统计口径", "Reporting period"), formatPeriod(latestFund.period || f.period)],
    [uiText("最新收入", "Latest revenue"), latestFund.revenueText || f.revenueText || "n/a"],
    [uiText("最新收入同比", "Revenue growth (YoY)"), fmtPctText(latestFund.revenueGrowthPct)],
    [uiText("最新经营利润率", "Latest operating margin"), fmtPctText(latestFund.operatingMarginPct)],
    [uiText("最新自由现金流", "Latest free cash flow"), latestFund.freeCashFlowText || "n/a"],
    [uiText("年度收入", "Annual revenue"), f.revenueText || "n/a"],
    [uiText("年度收入增长", "Annual revenue growth"), fmtPctText(f.revenueGrowthPct)],
    [uiText("年度经营利润率", "Annual operating margin"), fmtPctText(f.operatingMarginPct)],
    ["PE", fmtNum(q.trailingPE, 1)],
    ["Forward PE", fmtNum(q.forwardPE, 1)],
    [uiText("FCF收益率", "FCF yield"), fmtPctText(f.fcfYieldPct)],
    [uiText("负债/资产", "Debt to assets"), fmtPctText(f.debtToAssetsPct)]
  ];
  document.getElementById("fundamentalGrid").innerHTML = rows.map(([label, value]) => `
    <div class="metric"><span>${label}</span><strong>${value}</strong></div>
  `).join("");
}

function formatPeriod(period) {
  if (!period) return uiText("最近完整财年", "Last full fiscal year");
  const parts = [];
  if (period.fiscalYear) parts.push(`FY${period.fiscalYear}${period.period && period.period !== "FY" ? ` ${period.period}` : ""}`);
  if (period.start && period.end) parts.push(`${period.start}${uiText(" 至 ", " to ")}${period.end}`);
  return parts.join(" · ") || period.basis || uiText("最近完整财年", "Last full fiscal year");
}

function renderJudgments(item, researchItem) {
  const rows = [
    [uiText("生意模式", "Business model"), researchItem.businessModel || item.theme || "n/a"],
    [uiText("护城河", "Economic moat"), researchItem.moatEvidence || "n/a"],
    [uiText("主要风险", "Key risks"), researchItem.keyRisks || "n/a"],
    [uiText("AI 关系", "AI exposure"), researchItem.aiAngle || "n/a"],
    [uiText("增长潜力/催化剂", "Growth and catalysts"), researchItem.growthCatalysts || "n/a"],
    [uiText("需要跟踪的增长信号", "Growth signals to watch"), researchItem.growthSignals || "n/a"],
    [uiText("ETF 对比问题", "ETF comparison"), researchItem.judgment?.etfQuestion || uiText("它是否比 VTI/VOO/QQQ 更值得承担风险？", "Is the extra risk justified compared with VTI, VOO or QQQ?")],
    [uiText("行动建议", "Suggested action"), item.scores.action.positionNote || translateAction(item.scores.action.label)]
  ];
  document.getElementById("judgmentGrid").innerHTML = rows.map(([label, value]) => `
    <div class="judgment-card"><span>${label}</span><strong>${value}</strong></div>
  `).join("");
}

function renderDurability(item, researchItem) {
  const el = document.getElementById('durabilityAnalysis');
  if (!el) return;
  if (item.type === 'ETF') { el.innerHTML = `<p style="color:var(--muted)">${uiText("ETF 不适用此分析", "This analysis does not apply to ETFs")}</p>`; return; }
  const f = (researchItem.financials || {});
  const comp = item.scores.components || {};
  const vs = (valuationData && valuationData.stocks || []).find(s => s.symbol === item.symbol);

  const roe = f.roePct;
  const roeGrade = roe == null ? ['—','neutral'] : roe >= 20 ? [uiText("优秀", "Excellent"),'good'] : roe >= 15 ? [uiText("良好", "Good"),'ok'] : roe >= 10 ? [uiText("一般", "Average"),'warn'] : [uiText("偏低", "Low"),'bad'];
  const gm = f.grossMarginPct || (vs && vs.grossMargin);
  const gmGrade = gm == null ? ['—','neutral'] : gm >= 60 ? [uiText("强定价权", "Strong pricing power"),'good'] : gm >= 40 ? [uiText("较好", "Good"),'ok'] : gm >= 20 ? [uiText("一般", "Average"),'warn'] : [uiText("弱", "Weak"),'bad'];
  const om = f.operatingMarginPct || (vs && vs.ebitdaMargin);
  const omGrade = om == null ? ['—','neutral'] : om >= 30 ? [uiText("优秀", "Excellent"),'good'] : om >= 15 ? [uiText("健康", "Healthy"),'ok'] : om >= 5 ? [uiText("偏薄", "Thin"),'warn'] : [uiText("亏损", "Loss-making"),'bad'];
  const fcf = f.freeCashFlow;
  const fcfGrade = fcf == null ? ['—','neutral'] : fcf > 0 ? [uiText("正现金流 ✓", "Positive cash flow ✓"),'good'] : [uiText("负现金流 ✗", "Negative cash flow ✗"),'bad'];
  const debt = f.debtToAssetsPct;
  const debtGrade = debt == null ? ['—','neutral'] : debt <= 20 ? [uiText("很低", "Very low"),'good'] : debt <= 40 ? [uiText("合理", "Fair"),'ok'] : debt <= 60 ? [uiText("偏高", "Elevated"),'warn'] : [uiText("危险", "High risk"),'bad'];
  const moat = comp.moat;
  const moatGrade = moat == null ? ['—','neutral'] : moat >= 70 ? [uiText("宽护城河", "Wide moat"),'good'] : moat >= 50 ? [uiText("中等", "Moderate"),'ok'] : moat >= 30 ? [uiText("窄", "Narrow"),'warn'] : [uiText("几乎无", "Minimal"),'bad'];
  const revG = f.revenueGrowthPct;
  const revGrade = revG == null ? ['—','neutral'] : revG >= 20 ? [uiText("高增长", "High growth"),'good'] : revG >= 10 ? [uiText("稳健", "Steady"),'ok'] : revG >= 0 ? [uiText("缓慢", "Slow"),'warn'] : [uiText("萎缩", "Shrinking"),'bad'];

  const gradeClass = (g) => `dur-${g[1]}`;
  const metrics = [
    ['ROE', roe != null ? roe.toFixed(1) + '%' : '—', roeGrade, uiText("巴菲特看 15%+，不靠杠杆", "Buffett looks for 15%+ without leverage")],
    [uiText("毛利率", "Gross margin"), gm != null ? gm.toFixed(1) + '%' : '—', gmGrade, uiText("越高说明定价权越强", "Higher suggests stronger pricing power")],
    [uiText("经营利润率", "Operating margin"), om != null ? om.toFixed(1) + '%' : '—', omGrade, uiText("持续赚钱的核心指标", "A measure of sustainable earnings")],
    [uiText("自由现金流", "Free cash flow"), f.freeCashFlowText || '—', fcfGrade, uiText("真金白银 vs 纸面利润", "Cash generation versus accounting profit")],
    [uiText("负债/资产", "Debt to assets"), debt != null ? debt.toFixed(1) + '%' : '—', debtGrade, uiText("不靠借钱续命", "Reliance on borrowing")],
    [uiText("护城河评分", "Moat score"), moat != null ? moat.toFixed(0) + '/100' : '—', moatGrade, uiText("品牌/网络效应/转换成本/规模", "Brand, network effects, switching costs and scale")],
    [uiText("营收增长", "Revenue growth"), revG != null ? revG.toFixed(1) + '%' : '—', revGrade, uiText("持续增长能力", "Capacity for sustained growth")],
  ];

  const grades = [roeGrade, gmGrade, omGrade, fcfGrade, debtGrade, moatGrade, revGrade];
  const scoreMap = { good: 3, ok: 2, warn: 1, bad: 0, neutral: null };
  const validScores = grades.map(g => scoreMap[g[1]]).filter(v => v != null);
  const avgScore = validScores.length ? validScores.reduce((a,b) => a+b, 0) / validScores.length : null;
  let verdict = uiText("数据不足", "Insufficient data"), verdictClass = 'neutral';
  if (avgScore != null) {
    if (avgScore >= 2.3) { verdict = uiText("✅ 大概率能持续赚钱", "✅ Likely to sustain earnings"); verdictClass = 'good'; }
    else if (avgScore >= 1.5) { verdict = uiText("⚠️ 有一定不确定性", "⚠️ Earnings durability is uncertain"); verdictClass = 'warn'; }
    else { verdict = uiText("❌ 持续性存疑", "❌ Earnings may not be sustainable"); verdictClass = 'bad'; }
  }

  el.innerHTML = `
    <div class="dur-verdict dur-${verdictClass}"><strong>${verdict}</strong></div>
    <div class="dur-metrics">
      ${metrics.map(([label, value, grade, hint]) => `
        <div class="dur-item">
          <div class="dur-label">${label} <span class="dur-hint" data-tip="${hint}">ⓘ</span></div>
          <div class="dur-value">${value}</div>
          <div class="dur-grade ${gradeClass(grade)}">${grade[0]}</div>
        </div>
      `).join('')}
    </div>
    <div class="dur-note">${uiText("巴菲特：如果十年后它还在赚钱，而且你看得懂它怎么赚的——那就是好生意。", "Buffett’s lens: look for understandable businesses that can still earn money in ten years.")}</div>
  `;
}

function renderPriceReasonableness(item, researchItem) {
  const el = document.getElementById('priceReasonableness');
  if (!el) return;
  if (item.type === 'ETF') { el.innerHTML = `<p style="color:var(--muted)">${uiText("ETF 不适用此分析", "This analysis does not apply to ETFs")}</p>`; return; }
  const f = (researchItem.financials || {});
  const q = item.quote || {};
  const vs = (valuationData && valuationData.stocks || []).find(s => s.symbol === item.symbol);

  const pe = f.trailingPE || q.trailingPE || (vs && vs.pe);
  const fpe = f.forwardPE || q.forwardPE || (vs && vs.forwardPE);
  const peg = (vs && vs.peg) || f.pegRatio;

  // Earnings yield = 1/PE
  const earningsYield = pe ? (100 / pe) : null;
  const riskFreeRate = 4.3; // approximate 10Y treasury
  const eyGrade = earningsYield == null ? ['—','neutral'] : earningsYield >= riskFreeRate * 1.5 ? [uiText("有吸引力", "Attractive"),'good'] : earningsYield >= riskFreeRate ? [uiText("尚可", "Acceptable"),'ok'] : [uiText("不如买国债", "Below Treasury yields"),'bad'];

  // PE assessment
  const peGrade = pe == null ? ['—','neutral'] : pe <= 15 ? [uiText("便宜", "Inexpensive"),'good'] : pe <= 25 ? [uiText("合理", "Fair"),'ok'] : pe <= 40 ? [uiText("偏贵", "Expensive"),'warn'] : [uiText("很贵", "Very expensive"),'bad'];

  // Forward PE
  const fpeGrade = fpe == null ? ['—','neutral'] : fpe <= 15 ? [uiText("便宜", "Inexpensive"),'good'] : fpe <= 22 ? [uiText("合理", "Fair"),'ok'] : fpe <= 35 ? [uiText("偏贵", "Expensive"),'warn'] : [uiText("很贵", "Very expensive"),'bad'];

  // PEG
  const pegGrade = peg == null ? ['—','neutral'] : peg < 1 ? [uiText("增长未被定价", "Growth not priced in"),'good'] : peg <= 1.5 ? [uiText("合理", "Fair"),'ok'] : peg <= 2 ? [uiText("偏贵", "Expensive"),'warn'] : [uiText("过贵", "Overpriced"),'bad'];

  // 52-week range position
  const hi = q.fiftyTwoWeekHigh, lo = q.fiftyTwoWeekLow, price = q.regularMarketPrice;
  let rangePos = null, rangePosGrade = ['—','neutral'];
  if (hi && lo && price && hi !== lo) {
    rangePos = ((price - lo) / (hi - lo) * 100);
    rangePosGrade = rangePos <= 25 ? [uiText("接近底部", "Near the low"),'good'] : rangePos <= 50 ? [uiText("中下区间", "Lower midrange"),'ok'] : rangePos <= 75 ? [uiText("中上区间", "Upper midrange"),'warn'] : [uiText("接近顶部", "Near the high"),'bad'];
  }

  // Sector median comparison
  let vsMedianNote = '—';
  if (vs && vs.vsMedian) {
    const parts = [];
    if (vs.vsMedian.pe) parts.push(`PE ${vs.vsMedian.pe} ${uiText("vs 同业", "vs. peers")}`);
    if (vs.vsMedian.peg) parts.push(`PEG ${vs.vsMedian.peg}`);
    if (vs.vsMedian.evRevenue) parts.push(`EV/Rev ${vs.vsMedian.evRevenue}`);
    vsMedianNote = parts.join(' · ') || '—';
  }

  // FCF yield - try research data, then compute from comps
  const fcfY = f.fcfYieldPct || (vs && vs.fcfMargin && vs.evRevenue ? (vs.fcfMargin / vs.evRevenue) * 100 : null);
  const fcfYGrade = fcfY == null ? ['—','neutral'] : fcfY >= 5 ? [uiText("很有吸引力", "Very attractive"),'good'] : fcfY >= 3 ? [uiText("合理", "Fair"),'ok'] : fcfY >= 1 ? [uiText("偏低", "Low"),'warn'] : [uiText("几乎没有", "Negligible"),'bad'];

  const gradeClass = (g) => `dur-${g[1]}`;
  const metrics = [
    [uiText("PE（市盈率）", "Price to earnings"), pe != null ? pe.toFixed(1) + 'x' : '—', peGrade, uiText("花多少年赚回本", "Years of earnings to recoup the price")],
    ['Forward PE', fpe != null ? fpe.toFixed(1) + 'x' : '—', fpeGrade, uiText("预期盈利看估值", "Valuation based on expected earnings")],
    ['PEG', peg != null ? peg.toFixed(2) : '—', pegGrade, uiText("<1 增长未被定价，>2 偏贵", "Below 1: growth may be underpriced; above 2: potentially expensive")],
    [uiText("盈利收益率", "Earnings yield"), earningsYield != null ? earningsYield.toFixed(1) + '%' : '—', eyGrade, `${uiText("vs 无风险利率", "vs. risk-free rate")} ~${riskFreeRate}%`],
    [uiText("FCF 收益率", "FCF yield"), fcfY != null ? fcfY.toFixed(1) + '%' : '—', fcfYGrade, uiText("真实现金回报率", "Cash return on price")],
    [uiText("52周位置", "52-week range position"), rangePos != null ? rangePos.toFixed(0) + '%' : '—', rangePosGrade, `${lo ? '$'+lo.toFixed(0) : '?'} — ${hi ? '$'+hi.toFixed(0) : '?'}`],
    [uiText("vs 同业中位数", "Versus sector median"), vsMedianNote, [uiText("参考", "Reference"),'neutral'], uiText("和同板块公司比", "Compared with sector peers")],
  ];

  // Overall
  const allGrades = [peGrade, fpeGrade, pegGrade, eyGrade, fcfYGrade, rangePosGrade];
  const scoreMap = { good: 3, ok: 2, warn: 1, bad: 0, neutral: null };
  const valid = allGrades.map(g => scoreMap[g[1]]).filter(v => v != null);
  const avg = valid.length ? valid.reduce((a,b) => a+b, 0) / valid.length : null;
  let verdict = uiText("数据不足", "Insufficient data"), verdictClass = 'neutral';
  if (avg != null) {
    if (avg >= 2.3) { verdict = uiText("✅ 价格有吸引力", "✅ Attractive price"); verdictClass = 'good'; }
    else if (avg >= 1.5) { verdict = uiText("😐 价格合理，没有明显折扣", "😐 Fair price without a significant discount"); verdictClass = 'warn'; }
    else { verdict = uiText("🔴 偏贵，安全边际不足", "🔴 Expensive with a limited margin of safety"); verdictClass = 'bad'; }
  }

  el.innerHTML = `
    <div class="dur-verdict dur-${verdictClass}"><strong>${verdict}</strong></div>
    <div class="dur-metrics">
      ${metrics.map(([label, value, grade, hint]) => `
        <div class="dur-item">
          <div class="dur-label">${label} <span class="dur-hint" data-tip="${hint}">ⓘ</span></div>
          <div class="dur-value">${value}</div>
          <div class="dur-grade ${gradeClass(grade)}">${grade[0]}</div>
        </div>
      `).join('')}
    </div>
    <div class="dur-note">${uiText("巴菲特：如果需要计算器才觉得便宜，那就不够便宜。好机会是一眼看过去就知道的。", "Buffett’s lens: a compelling discount should be easy to recognize.")}</div>
  `;
}


const perspectiveFocus = {
  composite: {
    label: uiText("综合视角", "Overall perspective"),
    desc: uiText("平衡考量估值、质量、风险、动量、AI 暴露和个人适配度。", "Balances valuation, quality, risk, momentum, AI exposure and portfolio fit."),
    keys: ['value', 'quality', 'risk', 'momentum', 'aiExposure', 'personalFit'],
    keyLabels: { value: uiText("估值", "Valuation"), quality: uiText("质量", "Quality"), risk: uiText("风险", "Risk"), momentum: uiText("动量", "Momentum"), aiExposure: uiText("AI暴露", "AI exposure"), personalFit: uiText("个人适配", "Portfolio fit") },
  },
  buffett_munger: {
    label: uiText("巴菲特/芒格", "Buffett and Munger"),
    desc: uiText("重视看得懂的生意、护城河、现金流质量、长期确定性和安全边际。不碰看不懂的。", "Favors understandable businesses, durable moats, cash flow and a margin of safety."),
    keys: ['moat', 'quality', 'value', 'risk'],
    keyLabels: { moat: uiText("护城河", "Economic moat"), quality: uiText("质量", "Quality"), value: uiText("估值/安全边际", "Value and margin of safety"), risk: uiText("风险", "Risk") },
  },
  bogle: {
    label: uiText("博格", "Bogle"),
    desc: uiText("低成本、宽基分散、少决策、少交易。偏好 ETF，怀疑个股选择能力。", "Favors low costs, diversification and fewer trades through ETFs rather than stock picking."),
    keys: ['expense', 'diversification', 'cost'],
    keyLabels: { expense: uiText("费率", "Expense ratio"), diversification: uiText("分散度", "Diversification"), cost: uiText("成本", "Cost") },
  },
  peter_lynch: {
    label: uiText("彼得·林奇", "Peter Lynch"),
    desc: uiText("看得懂的成长故事、真实业务变化、增长与估值是否匹配（PEG）。", "Looks for understandable growth and valuations supported by business changes and PEG."),
    keys: ['quality', 'value', 'momentum', 'personalFit'],
    keyLabels: { quality: uiText("业务质量", "Business quality"), value: uiText("PEG/估值", "PEG and valuation"), momentum: uiText("增长势头", "Growth momentum"), personalFit: uiText("理解度", "Familiarity") },
  },
  howard_marks: {
    label: uiText("霍华德·马克斯", "Howard Marks"),
    desc: uiText("重视周期位置、下行风险控制、市场情绪，避免乐观预期过度透支。", "Considers cycles, downside risk and sentiment to avoid overpaying for optimism."),
    keys: ['risk', 'value', 'momentum'],
    keyLabels: { risk: uiText("下行风险", "Downside risk"), value: uiText("估值纪律", "Valuation discipline"), momentum: uiText("市场情绪", "Market sentiment") },
  },
  tech_growth_risk: {
    label: uiText("科技成长", "Tech growth"),
    desc: uiText("关注 AI/云/芯片/软件平台机会，同时用估值和风险约束仓位。", "Seeks AI, cloud, chip and software opportunities while limiting positions by valuation and risk."),
    keys: ['aiExposure', 'quality', 'value', 'risk', 'momentum'],
    keyLabels: { aiExposure: uiText("AI/科技暴露", "AI and tech exposure"), quality: uiText("平台质量", "Platform quality"), value: uiText("估值", "Valuation"), risk: uiText("风险", "Risk"), momentum: uiText("动量", "Momentum") },
  },
};

function renderPerspectiveDetail(item, researchItem) {
  const components = item.scores.components || {};
  const notes = item.scores.explanation || [];
  const positives = researchItem.judgment?.positives || [];
  const concerns = researchItem.judgment?.concerns || [];
  const pf = perspectiveFocus[activePerspective] || perspectiveFocus.composite;
  const score = item.scores.perspectives[activePerspective];

  const keyScores = pf.keys
    .filter(k => components[k] != null)
    .map(k => `${pf.keyLabels[k] || k} ${fmtNum(components[k])}`)
    .join('，');

  document.getElementById("perspectiveDetail").innerHTML = `
    <p><strong>${pf.label}</strong> ${uiText("当前评分：", "Current score: ")}${fmtNum(score, 1)}。</p>
    <p style="color:var(--muted);font-size:13px;margin:-4px 0 8px">${pf.desc}</p>
    <p>${uiText("关键分项：", "Key factors: ")}${keyScores || uiText("暂无数据", "No data")}</p>
    <p>${uiText("支持理由：", "Supporting evidence: ")}${[...positives, ...notes].slice(0, 3).join(" ") || uiText("暂无明确支持理由。", "No supporting evidence available.")}</p>
    <p>${uiText("主要反方：", "Counterarguments: ")}${concerns.slice(0, 3).join(" ") || researchItem.keyRisks || uiText("暂无明确反方。", "No counterargument available.")}</p>
  `;
}

function expertFootprintsForSymbol(symbol) {
  const experts = config.expertFootprints || [];
  const matches = [];
  experts.forEach((expert) => {
    (expert.actions || []).forEach((action) => {
      if (action.symbol === symbol) {
        matches.push({
          expert: expert.expert,
          style: expert.style,
          lastUpdated: expert.lastUpdated,
          ...action
        });
      }
    });
  });
  return matches;
}

function renderSymbolExpertFootprints(symbol) {
  const container = document.getElementById("symbolExpertFootprints");
  // Try expert-holdings.json first for rich data
  const experts = (expertHoldings && expertHoldings.experts) || [];
  const richMatches = [];
  experts.forEach(expert => {
    (expert.topHoldings || []).forEach(h => {
      if (h.symbol === symbol) {
        richMatches.push({ expert: expert.name, quarter: expert.quarter, totalValue: expert.totalValue, ...h });
      }
    });
  });
  if (richMatches.length) {
    container.innerHTML = richMatches.map(m => {
      const color = changeColors[m.change] || '#8e8e93';
      const label = changeLabels[m.change] || m.change;
      return `
        <div class="symbol-expert-card rich">
          <div class="symbol-expert-header">
            <strong>${m.expert}</strong>
            <span class="expert-badge">${m.quarter}</span>
          </div>
          <div class="symbol-expert-stats">
            <span class="stat">${uiText("仓位", "Weight")} <strong>${m.pctOfPortfolio ? m.pctOfPortfolio.toFixed(1) + '%' : '—'}</strong></span>
            <span class="stat">${uiText("变化", "Change")} <strong style="color:${color}">${label}</strong></span>
            <span class="stat change-date">${e.quarter} · ${e.filingDate}</span>
          </div>
          <p>${m.changeDetail}</p>
          ${m.trendSignal ? `<p class="trend-signal-inline">${m.trendSignal}</p>` : ''}
          ${m.quarterHistory ? `<div class="quarter-trend">${m.quarterHistory.map(q => 
            `<span class="qt-item" title="${q.action}">${q.q}: ${(q.shares/1e6).toFixed(1)}M (${q.pct}%)</span>`
          ).join(' → ')}</div>` : ''}
        </div>
      `;
    }).join('');
    return;
  }
  // Fallback to config expertFootprints
  const matches = expertFootprintsForSymbol(symbol);
  if (!matches.length) {
    container.innerHTML = `
      <div class="symbol-expert-card">
        <strong>${uiText("暂无相关专家足迹", "No related holdings")}</strong>
        <p>${uiText("当前专家足迹库里没有和 ", "No investor holdings found for ")}${symbol}${uiText(" 直接相关的持仓记录。", ".")}</p>
      </div>
    `;
    return;
  }
  container.innerHTML = matches.map((match) => `
    <div class="symbol-expert-card">
      <strong>${match.expert}</strong>
      <span>${match.action}</span>
      <span>${uiText("参考价值：", "Relevance: ")}${match.relevance}</span>
      <p>${match.note} ${match.lastUpdated ? `${uiText("数据说明：", "Data note: ")}${match.lastUpdated}。` : ""}</p>
    </div>
  `).join("");
}

const changeColors = { new: '#222222', increased: '#008a05', reduced: '#c13515', exited: '#c13515', unchanged: '#929292', held: '#929292', new_top10: '#222222' };
const changeLabels = { new: uiText("新建", "New"), increased: uiText("加仓", "Increased"), reduced: uiText("减持", "Reduced"), exited: uiText("清仓", "Exited"), unchanged: uiText("不变", "Unchanged"), held: uiText("维持", "Held"), new_top10: uiText("新进前十", "New to top ten") };

function getWatchlistTickers() {
  return (config.tickers || []).map(t => t.symbol);
}

let activeExpertSort = 'default';

const expertSortOptions = {
  default: { label: uiText("默认", "Default"), fn: null },
  aum_desc: { label: 'AUM ↓', fn: (a, b) => parseAUM(b.totalValue) - parseAUM(a.totalValue) },
  aum_asc: { label: 'AUM ↑', fn: (a, b) => parseAUM(a.totalValue) - parseAUM(b.totalValue) },
  overlap: { label: uiText("重叠多", "Most overlap"), fn: (a, b, wl) => countOverlap(b, wl) - countOverlap(a, wl) },
  activity: { label: uiText("动作多", "Most activity"), fn: (a, b) => countActivity(b) - countActivity(a) },
  name: { label: uiText("名称 A-Z", "Name A–Z"), fn: (a, b) => (a.name || '').localeCompare(b.name || '') }
};

function parseAUM(val) {
  if (!val) return 0;
  const match = val.match(/([\d.]+)\s*([TBM])/i);
  if (!match) return 0;
  let num = parseFloat(match[1]) || 0;
  const unit = match[2].toUpperCase();
  if (unit === 'T') num *= 1000;
  if (unit === 'M') num /= 1000;
  return num; // returns in billions
}

function countOverlap(expert, wl) {
  return (expert.topHoldings || []).filter(h => wl.includes(h.symbol)).length;
}

function countActivity(expert) {
  const all = [...(expert.topHoldings || []), ...(expert.notableMoves || [])];
  return all.filter(h => h.change && h.change !== 'unchanged' && h.change !== 'held').length;
}

function renderExperts() {
  const experts = (expertHoldings && expertHoldings.experts) || [];
  const fallback = config.expertFootprints || [];
  const list = document.getElementById("expertList");
  const source = experts.length ? experts : fallback;
  if (!source.length) return;
  const wlTickers = getWatchlistTickers();

  // Render sort tabs
  const sortTabsEl = document.getElementById('expertSortTabs');
  if (sortTabsEl) {
    sortTabsEl.innerHTML = Object.entries(expertSortOptions).map(([key, opt]) =>
      `<button class="sector-tab ${key === activeExpertSort ? 'active' : ''}" data-sort="${key}" type="button">${opt.label}</button>`
    ).join('');
    sortTabsEl.querySelectorAll('.sector-tab').forEach(btn => {
      btn.onclick = () => { activeExpertSort = btn.dataset.sort; activeExpert = 0; renderExperts(); };
    });
  }

  // Sort
  const indexed = source.map((e, i) => ({ ...e, _origIndex: i }));
  const sortOpt = expertSortOptions[activeExpertSort];
  const sorted = sortOpt && sortOpt.fn ? [...indexed].sort((a, b) => sortOpt.fn(a, b, wlTickers)) : indexed;

  list.innerHTML = sorted.map((expert, index) => {
    const name = expert.name || expert.expert;
    const quarter = expert.quarter || '';
    const totalValue = expert.totalValue || '';
    const overlap = (expert.topHoldings || []).filter(h => wlTickers.includes(h.symbol)).length;
    const activity = countActivity(expert);
    return `
      <button class="expert-row ${index === activeExpert ? "selected" : ""}" data-index="${index}" data-orig="${expert._origIndex}" type="button">
        <span class="ticker">${name}</span>
        <span class="subline">${expert.style}</span>
        <span class="expert-meta">
          ${quarter ? `<span class="expert-badge">${quarter}</span>` : ''}
          ${totalValue ? `<span class="expert-badge">${totalValue}</span>` : ''}
          ${overlap > 0 ? `<span class="expert-badge overlap">${overlap} ${uiText("只重叠", "overlapping holdings")}</span>` : ''}
          ${activity > 0 ? `<span class="expert-badge">${activity} ${uiText("个动作", "changes")}</span>` : ''}
        </span>
      </button>
    `;
  }).join("");
  list.querySelectorAll(".expert-row").forEach((row) => {
    row.addEventListener("click", () => {
      activeExpert = Number(row.dataset.index);
      renderExperts();
    });
  });
  if (sorted.length) {
    renderExpertDetailV2(sorted[activeExpert]);
  } else {
    renderExpertDetail(fallback[activeExpert]);
  }
}

function renderExpertDetail(expert) {
  if (!expert) return;
  document.getElementById("expertName").textContent = expert.expert;
  document.getElementById("expertStyle").textContent = `${expert.style} · ${expert.lastUpdated}`;
  const actions = expert.actions || [];
  document.getElementById("expertActions").innerHTML = actions.map((action) => `
    <div class="expert-action">
      <strong>${action.symbol}</strong>
      <span>${action.action}</span>
      <span>${uiText("相关性：", "Relevance: ")}${action.relevance}</span>
      <p>${action.note}</p>
    </div>
  `).join("") + `
    <div class="expert-action">
      <strong>${uiText("说明", "Notes")}</strong>
      <span>${uiText("不是抄作业", "Not a trade recommendation")}</span>
      <span>${uiText("13F 延迟", "13F reporting delay")}</span>
      <p>${uiText("专家足迹只作为参考信号。真实仓位、成本、对冲和卖出动作可能已经变化。", "Reported holdings are for reference. Positions, costs, hedges and sales may have changed.")}</p>
    </div>
  `;
}

function renderExpertDetailV2(expert) {
  if (!expert) return;
  const wlTickers = getWatchlistTickers();
  document.getElementById("expertName").textContent = expert.name;
  document.getElementById("expertStyle").textContent = `${expert.style} · ${expert.quarter}${uiText(" · 申报日期 ", " · Filed ")}${expert.filingDate} · AUM ${expert.totalValue}`;
  const allHoldings = expert.topHoldings || [];
  const coreHoldings = allHoldings.slice(0, 10);
  const notableMoves = (expert.notableMoves || []).concat(allHoldings.slice(10));
  const makeRow = (h, i) => {
    const color = changeColors[h.change] || '#8e8e93';
    const label = changeLabels[h.change] || h.change;
    const isOverlap = wlTickers.includes(h.symbol);
    const pctDisplay = h.pctOfPortfolio ? h.pctOfPortfolio.toFixed(1) + '%' : '—';
    return `
      <tr class="${isOverlap ? 'overlap-row' : ''}">
        <td>${i + 1}</td>
        <td><strong>${h.symbol}</strong>${isOverlap ? ' <span class="overlap-dot">●</span>' : ''}</td>
        <td>${h.name}</td>
        <td>${pctDisplay}</td>
        <td><span class="change-badge" style="color:${color}">${label}</span></td>
        <td>${h.changeDetail} <span class="change-date">(${expert.quarter}, ${expert.filingDate})</span></td>
      </tr>
    `;
  };
  const coreRows = coreHoldings.map((h, i) => makeRow(h, i)).join('');
  const activeNotable = notableMoves.filter(h => h.change && h.change !== 'unchanged' && h.change !== 'held');
  const notableRows = activeNotable.map((h, i) => makeRow(h, i)).join('');
  document.getElementById("expertActions").innerHTML = `
    <div class="expert-insight">
      <strong>${uiText("💡 解读：", "💡 Insight:")}</strong> ${expert.keyInsight || expert.analystNote || ''}
    </div>
    <table class="holdings-table">
      <thead>
        <tr><th>#</th><th>${uiText("代码", "Ticker")}</th><th>${uiText("公司", "Company")}</th><th>${uiText("仓位", "Weight")}</th><th>${uiText("变化", "Change")}</th><th>${uiText("详情", "Details")}</th></tr>
      </thead>
      <tbody>${coreRows}</tbody>
    </table>
    ${activeNotable.length ? `
    <div class="notable-moves">
      <h4>${uiText("📌 其他重要动向", "📌 Other notable moves")}</h4>
      <table class="holdings-table notable">
        <thead>
          <tr><th>#</th><th>${uiText("代码", "Ticker")}</th><th>${uiText("公司", "Company")}</th><th>${uiText("仓位", "Weight")}</th><th>${uiText("变化", "Change")}</th><th>${uiText("详情", "Details")}</th></tr>
        </thead>
        <tbody>${notableRows}</tbody>
      </table>
    </div>` : ''}
    ${(expert.trendSummary && expert.trendSummary.length) ? `
    <div class="trend-summary">
      <h4>${uiText("📈 趋势信号", "📈 Trends")}</h4>
      ${expert.trendSummary.map(s => `<div class="trend-signal">${s}</div>`).join('')}
    </div>` : ''}
    <div class="expert-action disclaimer">
      <strong>⚠️ ${uiText("说明", "Notes")}</strong>
      <p>${uiText("13F 数据有 45 天延迟，不是抄作业信号。真实仓位、成本、对冲和卖出动作可能已变化。", "13F reports lag by up to 45 days. Positions, costs, hedges and sales may have changed.")}<span class="overlap-dot">●</span> = ${uiText("你的 watchlist 重叠股。", "also on your watchlist.")}</p>
    </div>
  `;
}

document.getElementById("refreshBtn").addEventListener("click", loadData);

// ===== Valuation Tab =====
let activeSector = 'all';

function renderValuation() {
  if (!valuationData || !valuationData.stocks) return;
  const stocks = valuationData.stocks;
  const sectors = ['all', ...new Set(stocks.map(s => s.sector))];
  const sectorLabels = { all: uiText("全部", "All") };

  // Sector tabs
  const tabsEl = document.getElementById('sectorTabs');
  if (tabsEl) {
    tabsEl.innerHTML = sectors.map(s => 
      `<button class="sector-tab ${s === activeSector ? 'active' : ''}" data-sector="${s}" type="button">${sectorLabels[s] || s}</button>`
    ).join('');
    tabsEl.querySelectorAll('.sector-tab').forEach(btn => {
      btn.onclick = () => { activeSector = btn.dataset.sector; renderValuation(); };
    });
  }

  const filtered = activeSector === 'all' ? stocks : stocks.filter(s => s.sector === activeSector);
  const sorted = [...filtered].sort((a, b) => (a.peg || 999) - (b.peg || 999));

  // Calculate sector medians
  const medians = {};
  sectors.filter(s => s !== 'all').forEach(sector => {
    const group = stocks.filter(s => s.sector === sector);
    const vals = (key) => group.map(s => s[key]).filter(v => v != null).sort((a,b) => a-b);
    const median = (arr) => arr.length ? arr[Math.floor(arr.length/2)] : null;
    medians[sector] = { evRevenue: median(vals('evRevenue')), evEbitda: median(vals('evEbitda')), pe: median(vals('pe')), peg: median(vals('peg')) };
  });

  const valClass = (val, med) => {
    if (val == null || med == null) return 'val-fair';
    const ratio = val / med;
    if (ratio < 0.85) return 'val-cheap';
    if (ratio > 1.15) return 'val-expensive';
    return 'val-fair';
  };

  const tableEl = document.getElementById('valuationTable');
  if (tableEl) {
    tableEl.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>#</th><th>${uiText("代码", "Ticker")}</th><th>${uiText("公司", "Company")}</th><th>${uiText("板块", "Sector")}</th>
            <th>${uiText("营收增速", "Revenue growth")}</th><th>${uiText("毛利率", "Gross margin")}</th><th>EBITDA%</th>
            <th>EV/Rev</th><th>EV/EBITDA</th><th>P/E</th><th>PEG</th>
            <th>${uiText("信号", "Signal")}</th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map((s, i) => {
            const med = medians[s.sector] || {};
            return `<tr>
              <td>${i+1}</td>
              <td><strong>${s.symbol}</strong></td>
              <td>${s.name}</td>
              <td><span class="moat-tag">${s.sector}</span></td>
              <td class="${s.revenueGrowth > 30 ? 'val-cheap' : s.revenueGrowth < 10 ? 'val-expensive' : ''}">${s.revenueGrowth != null ? s.revenueGrowth.toFixed(1)+'%' : '—'}</td>
              <td>${s.grossMargin != null ? s.grossMargin.toFixed(1)+'%' : '—'}</td>
              <td>${s.ebitdaMargin != null ? s.ebitdaMargin.toFixed(1)+'%' : '—'}</td>
              <td class="${valClass(s.evRevenue, med.evRevenue)}">${s.evRevenue != null ? s.evRevenue.toFixed(1)+'x' : '—'}</td>
              <td class="${valClass(s.evEbitda, med.evEbitda)}">${s.evEbitda != null ? s.evEbitda.toFixed(1)+'x' : '—'}</td>
              <td class="${valClass(s.pe, med.pe)}">${s.pe != null ? s.pe.toFixed(1)+'x' : '—'}</td>
              <td class="${valClass(s.peg, med.peg)}"><strong>${s.peg != null ? s.peg.toFixed(2) : '—'}</strong></td>
              <td>${s.signal || ''}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  // Insight section
  const insightEl = document.getElementById('valuationInsight');
  if (insightEl && sorted.length) {
    const cheapest = sorted[0];
    const priciest = sorted[sorted.length - 1];
    insightEl.innerHTML = `
      <strong>${uiText("💡 估值快照", "💡 Valuation snapshot")}</strong><br>
      ${uiText("PEG 最低（最便宜）：", "Lowest PEG: ")}<strong>${cheapest.symbol}</strong> (${cheapest.peg != null ? cheapest.peg.toFixed(2) : 'N/A'})
       |  ${uiText("PEG 最高：", "Highest PEG: ")}<strong>${priciest.symbol}</strong> (${priciest.peg != null ? priciest.peg.toFixed(2) : 'N/A'})<br>
      <em>${uiText("→ PEG < 1 表示增长未被充分定价，> 2 表示可能过贵。绿色=低估，红色=高估（vs 同板块中位数）", "PEG below 1 may indicate underpriced growth; above 2 may be expensive. Green/red indicate lower/higher valuations than sector medians.")}</em>
    `;
  }
}

// ===== Thesis Tracker Tab =====
const moatLabels = { brand: uiText("品牌", "Brand"), network: uiText("网络效应", "Network effects"), switching: uiText("转换成本", "Switching costs"), scale: uiText("规模经济", "Economies of scale"), cost: uiText("成本优势", "Cost advantage"), intangible: uiText("无形资产", "Intangible assets") };

// ===== Stock Detail: Earnings Countdown =====
function renderStockEarnings(symbol) {
  const el = document.getElementById('stockEarnings');
  if (!el) return;
  if (!earningsCalendar || !earningsCalendar.earnings) { el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无财报日历数据", "No earnings calendar data")}</p>`; return; }
  const entry = earningsCalendar.earnings.find(e => e.symbol === symbol);
  if (!entry || !entry.earningsDate) { el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无财报日期", "No earnings date available")}</p>`; return; }
  const today = new Date();
  const eDate = new Date(entry.earningsDate + 'T16:00:00');
  const diffDays = Math.ceil((eDate - today) / (1000 * 60 * 60 * 24));
  let status = '';
  if (diffDays < 0) status = `<span style="color:var(--muted)">${uiText("已发布", "Reported")} (${Math.abs(diffDays)} ${uiText("天前", "days ago")})</span>`;
  else if (diffDays === 0) status = `<span style="color:var(--bad);font-weight:800">${uiText("🔴 今天!", "🔴 Today!")}</span>`;
  else if (diffDays <= 7) status = `<span style="color:var(--bad);font-weight:800">⏰ ${diffDays} ${uiText("天后", "days away")}</span>`;
  else if (diffDays <= 30) status = `<span style="color:var(--accent);font-weight:600">${diffDays} ${uiText("天后", "days away")}</span>`;
  else status = `<span style="color:var(--muted)">${diffDays} ${uiText("天后", "days away")}</span>`;
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0">
      <div><strong>${uiText("下次财报:", "Next earnings:")}</strong> ${entry.earningsDate} ${entry.confirmed ? '✅' : '❓'}</div>
      <div>${status}</div>
    </div>
  `;
}

// ===== Stock Detail: Competitive Landscape =====
function renderStockCompetitive(symbol) {
  const el = document.getElementById('stockCompetitive');
  if (!el) return;
  if (!competitiveData || !competitiveData.companies) { el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无竞争分析数据", "No competitive analysis data")}</p>`; return; }
  const comp = competitiveData.companies.find(c => c.symbol === symbol);
  if (!comp) { el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无该股票竞争分析", "No competitive analysis for this stock")}</p>`; return; }
  const threatColors = { high: 'var(--bad)', medium: 'var(--accent)', low: 'var(--muted)' };
  const threatLabels = { high: uiText("高威胁", "High threat"), medium: uiText("中威胁", "Medium threat"), low: uiText("低威胁", "Low threat") };
  el.innerHTML = `
    <div style="margin-bottom:8px">
      <strong>${uiText("护城河:", "Moat:")}</strong> ${comp.moatType} (${comp.moatStrength}/5)
      <br><strong>${uiText("市场地位:", "Market position:")}</strong> ${comp.marketPosition}
    </div>
    <div style="font-size:13px">
      ${(comp.competitors || []).map(c => `
        <div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed var(--line)">
          <span>${c.name}</span>
          <span style="color:${threatColors[c.threat] || 'var(--muted)'}">${threatLabels[c.threat] || c.threat} · ${c.detail}</span>
        </div>
      `).join('')}
    </div>
    <div style="margin-top:8px;font-size:12px;color:var(--muted)">${comp.competitiveAdvantage}</div>
  `;
}

// ===== Stock Detail: Cross Analysis (Expert × Valuation) =====
function renderStockCrossAnalysis(symbol) {
  const el = document.getElementById('stockCrossAnalysis');
  if (!el) return;
  const signals = [];

  // Expert holdings signal
  if (expertHoldings && expertHoldings.experts) {
    const holders = [];
    const movers = [];
    expertHoldings.experts.forEach(expert => {
      const allHoldings = [...(expert.topHoldings || []), ...(expert.notableMoves || [])];
      const match = allHoldings.find(h => h.symbol === symbol);
      if (match) {
        if (match.change === 'increased' || match.change === 'new' || match.change === 'new_top10') {
          movers.push({ name: expert.name.split('/')[0].trim(), action: uiText("加仓", "Increased"), color: 'var(--good)', detail: match.changeDetail });
        } else if (match.change === 'reduced' || match.change === 'exited') {
          movers.push({ name: expert.name.split('/')[0].trim(), action: uiText("减持", "Reduced"), color: 'var(--bad)', detail: match.changeDetail });
        } else {
          holders.push(expert.name.split('/')[0].trim());
        }
      }
    });
    if (movers.length) {
      signals.push(`<div class="cross-signal"><strong>${uiText("🏛️ 专家动向:", "🏛️ Investor activity:")}</strong> ` +
        movers.map(m => `<span style="color:${m.color}">${m.name} ${m.action}</span>`).join(' · ') +
        `</div>`);
    }
    if (holders.length) {
      signals.push(`<div class="cross-signal" style="color:var(--muted)">${uiText("持有:", "Held by:")} ${holders.join(', ')}</div>`);
    }
  }

  // Valuation signal
  if (valuationData && valuationData.stocks) {
    const vs = valuationData.stocks.find(s => s.symbol === symbol);
    if (vs) {
      let pegSignal = '';
      if (vs.peg != null) {
        if (vs.peg < 1) pegSignal = `<span style="color:var(--good);font-weight:600">PEG ${vs.peg.toFixed(2)} — ${uiText("增长未被充分定价", "Growth may be underpriced")}</span>`;
        else if (vs.peg > 2) pegSignal = `<span style="color:var(--bad);font-weight:600">PEG ${vs.peg.toFixed(2)} — ${uiText("可能偏贵", "Potentially expensive")}</span>`;
        else pegSignal = `<span>PEG ${vs.peg.toFixed(2)} — ${uiText("估值合理", "Fairly valued")}</span>`;
      }
      if (pegSignal) signals.push(`<div class="cross-signal"><strong>${uiText("📊 估值:", "📊 Valuation:")}</strong> ${pegSignal} ${vs.signal ? '· ' + vs.signal : ''}</div>`);
    }
  }

  // Thesis signal
  if (thesisData && thesisData.theses) {
    const th = thesisData.theses.find(t => t.symbol === symbol);
    if (th) {
      signals.push(`<div class="cross-signal"><strong>${uiText("🎯 论点:", "🎯 Thesis:")}</strong> ${uiText("信心 ", "Conviction ")}${'⭐'.repeat(th.conviction)} (${th.conviction}/5) — ${th.thesis || ''}</div>`);
    }
  }

  // Earnings countdown signal
  if (earningsCalendar && earningsCalendar.earnings) {
    const ec = earningsCalendar.earnings.find(e => e.symbol === symbol);
    if (ec && ec.earningsDate) {
      const diffDays = Math.ceil((new Date(ec.earningsDate) - new Date()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 14) {
        signals.push(`<div class="cross-signal" style="color:var(--bad)"><strong>${uiText("⏰ 财报预警:", "⏰ Earnings alert:")}</strong> ${diffDays} ${uiText("天后", "days away")} (${ec.earningsDate})</div>`);
      }
    }
  }

  if (signals.length) {
    el.innerHTML = signals.join('');
  } else {
    el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无交叉分析信号", "No cross-analysis signals")}</p>`;
  }
}

function renderThesis() {
  if (!thesisData || !thesisData.theses) return;
  const container = document.getElementById('thesisCards');
  if (!container) return;

  const sorted = [...thesisData.theses].sort((a, b) => (b.conviction || 0) - (a.conviction || 0));

  container.innerHTML = sorted.map(t => `
    <div class="thesis-card">
      <div class="thesis-header">
        <h3>${t.symbol} — ${t.name}</h3>
        <span class="conviction conviction-${t.conviction}">⭐ ${t.conviction}/5</span>
      </div>
      <div class="thesis-summary">${t.thesis || ''}</div>
      <div class="thesis-moat">
        ${(t.moatType || []).map(m => `<span class="moat-tag">${moatLabels[m] || m}</span>`).join('')}
      </div>
      <div class="thesis-section">
        <h4>🚀 ${uiText("看涨理由", "Bull Case")}</h4>
        <ul>${(t.bullCase || []).map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <div class="thesis-section">
        <h4>⚠️ ${uiText("看跌理由", "Bear Case")}</h4>
        <ul>${(t.bearCase || []).map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      ${(t.catalysts && t.catalysts.length) ? `
      <div class="thesis-section">
        <h4>${uiText("🎯 催化剂", "🎯 Catalysts")}</h4>
        <div class="thesis-catalysts">
          ${t.catalysts.map(c => `
            <div class="catalyst-item">
              <span>${c.event}</span>
              <span class="catalyst-impact-${c.impact}">${c.date || ''} · ${c.impact === 'high' ? uiText("高影响", "High impact") : c.impact === 'medium' ? uiText("中影响", "Medium impact") : uiText("低影响", "Low impact")}</span>
            </div>
          `).join('')}
        </div>
      </div>` : ''}
      <div style="font-size:11px;color:var(--muted);margin-top:8px;">${uiText("更新：", "Updated: ")}${t.lastUpdated || 'N/A'}</div>
    </div>
  `).join('');
}
// ===== Expert Sub-Tab Navigation =====
document.querySelectorAll('.expert-sub-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.expert-sub-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.expert-subview').forEach(v => v.classList.remove('active'));
    tab.classList.add('active');
    const view = tab.dataset.subview;
    if (view === 'list') document.getElementById('expertListView').classList.add('active');
    else if (view === 'commonality') {
      document.getElementById('expertCommonalityView').classList.add('active');
      renderCommonality();
    }
  });
});

// ===== Commonality Analysis =====
let commonalityPrices = {};
let secFilingsData = [];

function buildConsensusData() {
  const experts = (expertHoldings && expertHoldings.experts) || [];
  if (!experts.length) return [];
  const tickerMap = {}; // symbol -> { name, experts: [{name, pct, change}], count }
  experts.forEach(expert => {
    const allH = [...(expert.topHoldings || []), ...(expert.notableMoves || [])];
    allH.forEach(h => {
      if (!h.symbol) return;
      if (!tickerMap[h.symbol]) tickerMap[h.symbol] = { name: h.name || h.symbol, experts: [], count: 0, changes: {} };
      tickerMap[h.symbol].experts.push({
        name: (expert.name || '').split('/')[0].trim(),
        pct: h.pctOfPortfolio || 0,
        change: h.change || 'unchanged'
      });
      tickerMap[h.symbol].count++;
      const c = h.change || 'unchanged';
      tickerMap[h.symbol].changes[c] = (tickerMap[h.symbol].changes[c] || 0) + 1;
    });
  });
  // Convert to array, filter multi-holder, sort by count desc
  return Object.entries(tickerMap)
    .filter(([, v]) => v.count >= 2)
    .map(([symbol, v]) => ({
      symbol,
      name: v.name,
      count: v.count,
      pctTotal: v.experts.length,
      avgWeight: v.experts.reduce((s, e) => s + e.pct, 0) / v.experts.length,
      maxWeight: Math.max(...v.experts.map(e => e.pct)),
      experts: v.experts,
      changes: v.changes,
      newBuys: (v.changes['new'] || 0) + (v.changes['new_top10'] || 0),
      increased: v.changes['increased'] || 0,
      reduced: v.changes['reduced'] || 0,
      exited: v.changes['exited'] || 0
    }))
    .sort((a, b) => b.count - a.count || b.avgWeight - a.avgWeight);
}

async function fetchConsensusPrices(symbols) {
  // Use Yahoo Finance v8 quote endpoint
  const symbolStr = symbols.join(',');
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${symbols[0]}?interval=1d&range=1d`);
    // Batch approach: fetch each individually (Yahoo v8 doesn't support batch well)
    const prices = {};
    await Promise.all(symbols.slice(0, 20).map(async sym => {
      try {
        const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=1d`);
        if (!r.ok) return;
        const d = await r.json();
        const meta = d.chart?.result?.[0]?.meta;
        if (meta) {
          prices[sym] = {
            price: meta.regularMarketPrice,
            prevClose: meta.previousClose || meta.chartPreviousClose,
            change: meta.regularMarketPrice - (meta.previousClose || meta.chartPreviousClose),
            changePct: ((meta.regularMarketPrice - (meta.previousClose || meta.chartPreviousClose)) / (meta.previousClose || meta.chartPreviousClose) * 100)
          };
        }
      } catch(e) { /* skip */ }
    }));
    return prices;
  } catch(e) {
    console.warn('Price fetch failed:', e);
    return {};
  }
}

async function fetchSECFilings() {
  // Fetch recent Form 4 and 13D/G filings from SEC EDGAR full-text search
  const experts = (expertHoldings && expertHoldings.experts) || [];
  const expertNames = experts.map(e => (e.name || '').split('/').pop().trim()).filter(Boolean);
  try {
    // Use SEC EDGAR EFTS (full-text search) for recent Form 4 filings
    const res = await fetch('https://efts.sec.gov/LATEST/search-index?q=%22form+4%22&dateRange=custom&startdt=' + getDateDaysAgo(7) + '&enddt=' + getToday() + '&forms=4,SC+13D,SC+13G&from=0&size=20', {
      headers: { 'User-Agent': 'Finance Dashboard research@example.com' }
    });
    if (!res.ok) return [];
    return await res.json();
  } catch(e) {
    console.warn('SEC filing fetch failed:', e);
    return [];
  }
}

function getToday() { return new Date().toISOString().slice(0, 10); }
function getDateDaysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }

async function renderCommonality() {
  const consensus = buildConsensusData();
  if (!consensus.length) {
    document.getElementById('consensusHeatmap').innerHTML = `<p style="color:var(--muted)">${uiText("暂无足够专家数据进行共性分析", "Too few reported holdings for consensus analysis")}</p>`;
    return;
  }

  const totalExperts = (expertHoldings && expertHoldings.experts || []).length;
  const wlTickers = getWatchlistTickers();

  // Render heatmap
  const maxCount = consensus[0].count;
  document.getElementById('consensusHeatmap').innerHTML = renderHeatmapHTML(consensus, maxCount, totalExperts, wlTickers);

  // Render consensus table
  document.getElementById('consensusTable').innerHTML = `
    <h3>${uiText("📊 共识排名", "📊 Consensus rankings")}</h3>
    <table class="holdings-table consensus">
      <thead>
        <tr>
          <th>#</th><th>${uiText("代码", "Ticker")}</th><th>${uiText("公司", "Company")}</th><th>${uiText("持有人数", "Investor count")}</th><th>${uiText("平均仓位", "Average weight")}</th>
          <th>${uiText("最重仓位", "Largest weight")}</th><th>${uiText("加仓", "Increased")}</th><th>${uiText("新买", "New purchases")}</th><th>${uiText("减持", "Reduced")}</th><th>${uiText("实时价格", "Live price")}</th><th>${uiText("涨跌", "Change")}</th>
        </tr>
      </thead>
      <tbody>
        ${consensus.map((c, i) => {
          const isWl = wlTickers.includes(c.symbol);
          const p = commonalityPrices[c.symbol];
          return `
            <tr class="${isWl ? 'overlap-row' : ''}">
              <td>${i + 1}</td>
              <td><strong>${c.symbol}</strong>${isWl ? ' <span class="overlap-dot">●</span>' : ''}</td>
              <td>${c.name}</td>
              <td><strong>${c.count}</strong> / ${totalExperts}</td>
              <td>${c.avgWeight.toFixed(1)}%</td>
              <td>${c.maxWeight.toFixed(1)}%</td>
              <td>${c.increased ? `<span style="color:var(--good)">+${c.increased}</span>` : '—'}</td>
              <td>${c.newBuys ? `<span style="color:var(--good);font-weight:700">🆕 ${c.newBuys}</span>` : '—'}</td>
              <td>${c.reduced ? `<span style="color:var(--bad)">-${c.reduced}</span>` : '—'}${c.exited ? ` <span style="color:var(--bad)">🚪${c.exited}</span>` : ''}</td>
              <td>${p ? `$${p.price.toFixed(2)}` : '—'}</td>
              <td class="${p ? (p.changePct >= 0 ? 'val-cheap' : 'val-expensive') : ''}">${p ? `${p.changePct >= 0 ? '+' : ''}${p.changePct.toFixed(2)}%` : '—'}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
    <div class="consensus-insights">
      <div class="expert-action disclaimer">
        <strong>${uiText("💡 解读", "💡 Interpretation")}</strong>
        <p>${uiText("共识度高不等于该买。多位大师持有说明标的经过了多重筛选，但 13F 有 45 天延迟。结合实时价格和 SEC 异动信号综合判断。", "Consensus is not a buy signal. Filings can lag by 45 days; consider current prices and SEC disclosures.")}<span class="overlap-dot">●</span> = ${uiText("你的 watchlist 重叠股。", "also on your watchlist.")}</p>
      </div>
    </div>
  `;

  // Render SEC filings placeholder
  document.getElementById('secFilings').innerHTML = `
    <h3>${uiText("📡 SEC 近期异动 (Form 4 / 13D/G)", "📡 Recent SEC filings (Form 4 / 13D/G)")}</h3>
    <div id="secFilingsContent" class="sec-filings-list">
      <p style="color:var(--muted)">${uiText("加载中...", "Loading...")}</p>
    </div>
  `;

  // Fetch real-time prices
  const symbols = consensus.slice(0, 20).map(c => c.symbol);
  commonalityPrices = await fetchConsensusPrices(symbols);
  document.getElementById('commonalityUpdatedAt').textContent = `${uiText("行情更新:", "Prices updated:")} ${new Date().toLocaleTimeString(dashboardLanguage)}`;
  // Re-render with prices
  renderCommonality_pricesOnly(consensus, totalExperts, wlTickers);

  // Fetch SEC filings
  await renderSECFilings(consensus);
}

function heatmapColor(ratio) {
  // ratio 0→1: green → yellow → orange → red
  const stops = [
    [0, 34, 197, 94],    // green
    [0.33, 234, 179, 8], // yellow
    [0.66, 249, 115, 22],// orange
    [1, 239, 68, 68]     // red
  ];
  let lo = stops[0], hi = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (ratio >= stops[i][0] && ratio <= stops[i + 1][0]) { lo = stops[i]; hi = stops[i + 1]; break; }
  }
  const t = (ratio - lo[0]) / (hi[0] - lo[0] || 1);
  const r = Math.round(lo[1] + t * (hi[1] - lo[1]));
  const g = Math.round(lo[2] + t * (hi[2] - lo[2]));
  const b = Math.round(lo[3] + t * (hi[3] - lo[3]));
  return `${r},${g},${b}`;
}

function renderHeatmapHTML(consensus, maxCount, totalExperts, wlTickers) {
  return `
    <div class="heatmap-title">
      <h3>${uiText("🔥 共识热力图", "🔥 Consensus heatmap")}</h3>
      <span class="heatmap-subtitle">${uiText("颜色 = 共识强度（持有人数 × 仓位）· 实时涨跌", "Color indicates consensus strength (investor count × weight) · live change")}</span>
    </div>
    <div class="heatmap-legend">
      <span>${uiText("低共识", "Low consensus")}</span>
      <div class="heatmap-legend-bar"></div>
      <span>${uiText("高共识", "High consensus")}</span>
    </div>
    <div class="heatmap-grid">
      ${consensus.slice(0, 30).map(c => {
        const countRatio = c.count / maxCount;
        const weightRatio = Math.min(1, c.avgWeight / 15);
        const heat = countRatio * 0.6 + weightRatio * 0.4;
        const rgb = heatmapColor(heat);
        const isWl = wlTickers.includes(c.symbol);
        const priceInfo = commonalityPrices[c.symbol];
        const priceHtml = priceInfo ? `<span class="hm-price ${priceInfo.changePct >= 0 ? 'up' : 'down'}">${priceInfo.changePct >= 0 ? '+' : ''}${priceInfo.changePct.toFixed(1)}%</span>` : '';
        return `
          <div class="hm-cell ${isWl ? 'wl' : ''}" style="background:rgba(${rgb},${0.2 + heat * 0.55})" title="${c.name}\n${c.count}/${totalExperts} ${uiText("位专家持有", "investors holding")}\n${uiText("平均仓位", "Average weight")} ${c.avgWeight.toFixed(1)}%">
            <span class="hm-symbol">${c.symbol}</span>
            <span class="hm-count">${c.count}/${totalExperts}</span>
            <div class="hm-count-bar"><div class="hm-count-fill" style="width:${countRatio * 100}%"></div></div>
            ${priceHtml}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderCommonality_pricesOnly(consensus, totalExperts, wlTickers) {
  // Update heatmap with prices
  const maxCount = consensus[0].count;
  document.getElementById('consensusHeatmap').innerHTML = renderHeatmapHTML(consensus, maxCount, totalExperts, wlTickers);

  // Update table prices
  const tbody = document.querySelector('.holdings-table.consensus tbody');
  if (tbody) {
    const rows = tbody.querySelectorAll('tr');
    consensus.forEach((c, i) => {
      if (!rows[i]) return;
      const cells = rows[i].querySelectorAll('td');
      const p = commonalityPrices[c.symbol];
      if (cells.length >= 11 && p) {
        cells[9].textContent = `$${p.price.toFixed(2)}`;
        cells[10].className = p.changePct >= 0 ? 'val-cheap' : 'val-expensive';
        cells[10].textContent = `${p.changePct >= 0 ? '+' : ''}${p.changePct.toFixed(2)}%`;
      }
    });
  }
}

async function renderSECFilings(consensus) {
  const el = document.getElementById('secFilingsContent');
  if (!el) return;
  const consensusSymbols = consensus.map(c => c.symbol);
  
  // Use pre-fetched sec-filings.json data
  if (secFilingsJSON && secFilingsJSON.symbolFilings) {
    const entries = [];
    consensusSymbols.forEach(sym => {
      const filings = secFilingsJSON.symbolFilings[sym];
      if (filings && filings.length) {
        filings.forEach(f => entries.push({ ...f, relatedSymbol: sym }));
      }
    });
    (secFilingsJSON.recentFilings || []).forEach(f => entries.push(f));
    
    if (!entries.length) {
      el.innerHTML = `<p style="color:var(--muted)">${uiText("近 14 天无相关 SEC 异动记录", "No related SEC filings in the past 14 days")}</p>`;
      return;
    }
    
    const seen = new Set();
    const unique = entries.filter(e => {
      const key = `${e.filer}-${e.date}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 25);
    
    el.innerHTML = unique.map(h => `
      <div class="sec-filing-row">
        <span class="sec-form">${h.form || 'Form 4'}</span>
        <span class="sec-filer">${h.filer || ''}${h.relatedSymbol ? ` <span class="overlap-dot" title="${uiText("共识股", "Consensus stock")}">(${h.relatedSymbol})</span>` : ''}</span>
        <span class="sec-date">${h.date || ''}</span>
        ${h.url ? `<a href="${h.url}" target="_blank" rel="noopener">→</a>` : ''}
      </div>
    `).join('');
    
    if (secFilingsJSON.generatedAt) {
      const age = Math.round((Date.now() - new Date(secFilingsJSON.generatedAt).getTime()) / 3600000);
      el.innerHTML += `<p style="font-size:11px;color:var(--muted);margin-top:8px">${uiText("数据更新:", "Data updated:")} ${new Date(secFilingsJSON.generatedAt).toLocaleString(dashboardLanguage)} (${age}h ago)</p>`;
    }
    return;
  }
  
  el.innerHTML = `<p style="color:var(--muted)">${uiText("暂无 SEC 数据。运行 update_sec_filings.py 获取最新数据。", "No SEC data. Run update_sec_filings.py to fetch recent filings.")}</p>`;
}

// Refresh button for commonality
document.getElementById('commonalityRefresh')?.addEventListener('click', () => {
  commonalityPrices = {};
  renderCommonality();
});

loadData().catch((error) => {
  document.body.innerHTML = `<main><h1>${uiText("看板加载失败", "Dashboard failed to load")}</h1><p>${error.message}</p></main>`;
});
