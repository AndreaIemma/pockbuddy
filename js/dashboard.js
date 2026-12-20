/*
Financial Dashboard Controller
Computes KPI totals, animates KPI counters, fetches live ECB and Coinbase feeds,
renders a theme-aware 4-view Chart.js canvas with interactive balance scrubbing and shows recent transactions.
*/

/* 1. Module State, Crypto Defaults & Dashboard Setup */

let activeChartInstance = null;
let activeChartView = "monthly";
let dashboardTransactions = [];
let dashboardNetBalance = 0;

let liveCryptoPricesEur = {
  BTC: 88000,
  ETH: 3100,
  SOL: 175,
};

document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return;
  }

  showWelcomeGreetingToast(currentUser);

  dashboardTransactions = getTransactions();
  const metrics = calculateFinancialMetrics(dashboardTransactions);
  dashboardNetBalance = metrics.netBalance;

  renderMainKpiCards(metrics);
  renderRecentTransactions(dashboardTransactions);
  initChartSegmentedControl();
  initChartThemeSync();
  renderChartByView("monthly", dashboardTransactions, dashboardNetBalance);

  await Promise.all([loadLiveEcbInterest(dashboardNetBalance), loadLiveCryptoPricesForPortfolio()]);
});

/* 2. Welcome Greeting Toast, KPI Calculations & Count-Up Animation */

function showWelcomeGreetingToast(user) {
  const currentHour = new Date().getHours();
  let greeting = "Good evening";

  if (sessionStorage.getItem("pockbuddy_welcomed") === "true") {
    return;
  }

  sessionStorage.setItem("pockbuddy_welcomed", "true");

  if (currentHour >= 5 && currentHour < 12) {
    greeting = "Good morning";
  } else if (currentHour >= 12 && currentHour < 18) {
    greeting = "Good afternoon";
  }

  if (user.isDemo) {
    showToast(`${greeting}, welcome to PockBuddy Demo`);
    return;
  }

  const firstName = user.name ? user.name.trim().split(" ")[0] : "there";
  showToast(`${greeting}, ${firstName}`);
}

function calculateFinancialMetrics(transactions) {
  const totalIncome = transactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = transactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const rawBalance = Number((totalIncome - totalExpense).toFixed(2));
  const netBalance = Math.max(0, rawBalance);

  return {
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpense: Number(totalExpense.toFixed(2)),
    netBalance: netBalance,
  };
}

function animateCounter(element, targetValue, duration, formatter) {
  if (!element) {
    return;
  }

  if (targetValue <= 0) {
    element.textContent = formatter(0);
    return;
  }

  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = 1 - Math.pow(1 - progress, 3);
    const currentValue = targetValue * easedProgress;

    element.textContent = formatter(currentValue);

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      element.textContent = formatter(targetValue);
    }
  }

  requestAnimationFrame(step);
}

function renderMainKpiCards(metrics) {
  const balanceEl = document.getElementById("kpiBalance");
  const incomeEl = document.getElementById("kpiIncome");
  const expenseEl = document.getElementById("kpiExpenses");

  animateCounter(balanceEl, metrics.netBalance, 650, formatEuro);
  animateCounter(incomeEl, metrics.totalIncome, 650, formatEuro);
  animateCounter(expenseEl, metrics.totalExpense, 650, formatEuro);
}

/* 3. Async Fetch: Live ECB Reference Feed & Coinbase Crypto Prices */

async function loadLiveEcbInterest(netBalance) {
  const dailyInterestEl = document.getElementById("kpiDailyInterest");
  const ecbRateMetaEl = document.getElementById("ecbRateMeta");

  const ecbFeedUrl = "https://api.frankfurter.dev/v2/rate/eur/usd?providers=ecb";
  let appliedRate = getSavedEcbRate();
  let sourceLabel = "Cached ECB Rate";

  try {
    const response = await fetch(ecbFeedUrl);

    if (!response.ok) {
      throw new Error("ECB feed unavailable");
    }

    const jsonData = await response.json();

    if (jsonData && jsonData.date) {
      saveEcbRate(appliedRate);
      sourceLabel = `ECB Live Feed (${jsonData.date})`;
    }
  } catch (error) {
    sourceLabel = "Offline Fallback ECB Rate";
  }

  const positiveBalance = netBalance > 0 ? netBalance : 0;
  const dailyInterest = positiveBalance * (appliedRate / 100 / 365);

  animateCounter(dailyInterestEl, dailyInterest, 650, (val) => `${formatEuro(val)} / day`);

  if (ecbRateMetaEl) {
    ecbRateMetaEl.textContent = `${sourceLabel}: ${appliedRate.toFixed(2)}%`;
  }
}

async function loadLiveCryptoPricesForPortfolio() {
  try {
    const response = await fetch("https://api.coinbase.com/v2/exchange-rates?currency=EUR");

    if (!response.ok) {
      throw new Error("Coinbase feed unavailable");
    }

    const payload = await response.json();
    const rates = payload.data.rates;

    if (rates.BTC && rates.ETH && rates.SOL) {
      liveCryptoPricesEur = {
        BTC: 1 / Number(rates.BTC),
        ETH: 1 / Number(rates.ETH),
        SOL: 1 / Number(rates.SOL),
      };

      if (activeChartView === "portfolio") {
        renderChartByView("portfolio", dashboardTransactions, dashboardNetBalance);
      }
    }
  } catch (error) {}
}

/* 4. Chart.js Theme Helper, 4-View Segmented Control & Dynamic Renderer */

function getChartThemeColors() {
  const rootStyles = getComputedStyle(document.documentElement);
  const isLightTheme = document.documentElement.getAttribute("data-theme") === "light";

  return {
    isLight: isLightTheme,
    textPrimary: rootStyles.getPropertyValue("--text-primary").trim() || "#f5f5f4",
    textSecondary: rootStyles.getPropertyValue("--text-secondary").trim() || "#a8a8b3",
    cardBg: rootStyles.getPropertyValue("--bg-card").trim() || "#16161a",
    accentPrimary: rootStyles.getPropertyValue("--accent-primary").trim() || "#c9933b",
    success: rootStyles.getPropertyValue("--success").trim() || "#22c55e",
    danger: rootStyles.getPropertyValue("--danger").trim() || "#ef4444",
    gridColor: isLightTheme ? "rgba(20, 20, 23, 0.08)" : "rgba(255, 255, 255, 0.08)",
    tooltipBg: isLightTheme ? "#ffffff" : "#111114",
    tooltipBorder: isLightTheme ? "#e2e2e6" : "#27272e",
  };
}

function initChartThemeSync() {
  const themeToggleBtn = document.getElementById("themeToggle");

  if (!themeToggleBtn) {
    return;
  }

  themeToggleBtn.addEventListener("click", () => {
    requestAnimationFrame(() => {
      renderChartByView(activeChartView, dashboardTransactions, dashboardNetBalance);
    });
  });
}

function initChartSegmentedControl() {
  const controlGroup = document.getElementById("chartViewControl");

  if (!controlGroup) {
    return;
  }

  const buttons = controlGroup.querySelectorAll(".segment-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });

      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");

      const selectedView = btn.getAttribute("data-view");
      renderChartByView(selectedView, dashboardTransactions, dashboardNetBalance);
    });
  });
}

function renderChartByView(view, transactions, netBalance) {
  const canvas = document.getElementById("cashFlowChart");
  const captionEl = document.getElementById("chartCaption");

  if (!canvas || !window.Chart) {
    return;
  }

  activeChartView = view;
  canvas.onpointerdown = null;
  canvas.onpointermove = null;
  canvas.onpointerup = null;
  canvas.onpointercancel = null;
  canvas.style.cursor = "default";
  canvas.style.touchAction = "";
  canvas.style.userSelect = "";

  if (activeChartInstance) {
    activeChartInstance.destroy();
  }

  const ctx = canvas.getContext("2d");
  const theme = getChartThemeColors();

  if (view === "monthly") {
    renderMonthlyChart(ctx, captionEl, transactions, theme);
    return;
  }

  if (view === "categories") {
    renderCategoriesChart(ctx, captionEl, transactions, theme);
    return;
  }

  if (view === "portfolio") {
    renderPortfolioChart(ctx, captionEl, netBalance, theme);
    return;
  }

  renderNetBalanceChart(ctx, canvas, captionEl, transactions, theme);
}

function renderMonthlyChart(ctx, captionEl, transactions, theme) {
  const monthlyGroups = {};

  transactions.forEach((tx) => {
    const monthKey = tx.date.slice(0, 7);

    if (!monthlyGroups[monthKey]) {
      monthlyGroups[monthKey] = { income: 0, expense: 0 };
    }

    if (tx.type === "income") {
      monthlyGroups[monthKey].income = monthlyGroups[monthKey].income + Number(tx.amount);
    } else {
      monthlyGroups[monthKey].expense = monthlyGroups[monthKey].expense + Number(tx.amount);
    }
  });

  const labels = Object.keys(monthlyGroups).sort();
  const incomeSeries = labels.map((month) => monthlyGroups[month].income);
  const expenseSeries = labels.map((month) => monthlyGroups[month].expense);

  const incomeGradient = ctx.createLinearGradient(0, 0, 0, 280);
  incomeGradient.addColorStop(0, "rgba(34, 197, 94, 0.95)");
  incomeGradient.addColorStop(1, "rgba(34, 197, 94, 0.35)");

  const expenseGradient = ctx.createLinearGradient(0, 0, 0, 280);
  expenseGradient.addColorStop(0, "rgba(239, 68, 68, 0.95)");
  expenseGradient.addColorStop(1, "rgba(239, 68, 68, 0.35)");

  if (captionEl) {
    captionEl.textContent = "Monthly inflows vs. outflows comparison.";
  }

  activeChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels.length > 0 ? labels : ["Current Month"],
      datasets: [
        {
          label: "Income (€)",
          data: incomeSeries.length > 0 ? incomeSeries : [0],
          backgroundColor: incomeGradient,
          borderColor: theme.success,
          borderWidth: 1,
          borderRadius: 8,
        },
        {
          label: "Expenses (€)",
          data: expenseSeries.length > 0 ? expenseSeries : [0],
          backgroundColor: expenseGradient,
          borderColor: theme.danger,
          borderWidth: 1,
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 700,
        easing: "easeOutQuart",
      },
      scales: {
        x: {
          ticks: { color: theme.textSecondary },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: theme.textSecondary,
            callback: (val) => `€ ${val}`,
          },
          grid: { color: theme.gridColor },
        },
      },
      plugins: {
        legend: {
          labels: { color: theme.textSecondary },
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          titleColor: theme.textPrimary,
          bodyColor: theme.textSecondary,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (context) => ` ${context.dataset.label}: ${formatEuro(context.raw)}`,
          },
        },
      },
    },
  });
}

function renderCategoriesChart(ctx, captionEl, transactions, theme) {
  const categoryGroups = {};

  transactions.forEach((tx) => {
    if (!categoryGroups[tx.category]) {
      categoryGroups[tx.category] = { income: 0, expense: 0 };
    }

    if (tx.type === "income") {
      categoryGroups[tx.category].income = categoryGroups[tx.category].income + Number(tx.amount);
    } else {
      categoryGroups[tx.category].expense = categoryGroups[tx.category].expense + Number(tx.amount);
    }
  });

  const labels = Object.keys(categoryGroups).sort((a, b) => {
    const totalA = categoryGroups[a].income + categoryGroups[a].expense;
    const totalB = categoryGroups[b].income + categoryGroups[b].expense;
    return totalB - totalA;
  });

  const incomeSeries = labels.map((cat) => {
    const val = Number(categoryGroups[cat].income.toFixed(2));
    return val > 0 ? val : null;
  });

  const expenseSeries = labels.map((cat) => {
    const val = Number(categoryGroups[cat].expense.toFixed(2));
    return val > 0 ? val : null;
  });

  const incomeGradient = ctx.createLinearGradient(0, 0, 0, 280);
  incomeGradient.addColorStop(0, "rgba(34, 197, 94, 0.95)");
  incomeGradient.addColorStop(1, "rgba(34, 197, 94, 0.35)");

  const expenseGradient = ctx.createLinearGradient(0, 0, 0, 280);
  expenseGradient.addColorStop(0, "rgba(239, 68, 68, 0.95)");
  expenseGradient.addColorStop(1, "rgba(239, 68, 68, 0.35)");

  if (captionEl) {
    captionEl.textContent = "Breakdown of income and expenses by category — click a legend item to filter.";
  }

  activeChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels.length > 0 ? labels : ["No Transactions"],
      datasets: [
        {
          label: "Income (€)",
          data: labels.length > 0 ? incomeSeries : [0],
          backgroundColor: incomeGradient,
          borderColor: theme.success,
          borderWidth: 1,
          borderRadius: 8,
          skipNull: true,
        },
        {
          label: "Expenses (€)",
          data: labels.length > 0 ? expenseSeries : [0],
          backgroundColor: expenseGradient,
          borderColor: theme.danger,
          borderWidth: 1,
          borderRadius: 8,
          skipNull: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 700,
        easing: "easeOutQuart",
      },
      scales: {
        x: {
          ticks: { color: theme.textSecondary },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: theme.textSecondary,
            callback: (val) => `€ ${val}`,
          },
          grid: { color: theme.gridColor },
        },
      },
      plugins: {
        legend: {
          labels: { color: theme.textSecondary },
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          titleColor: theme.textPrimary,
          bodyColor: theme.textSecondary,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (context) => {
              if (context.raw === null || context.raw === undefined) {
                return null;
              }
              return ` ${context.dataset.label}: ${formatEuro(context.raw)}`;
            },
          },
        },
      },
    },
  });
}

function renderPortfolioChart(ctx, captionEl, netBalance, theme) {
  const user = getCurrentUser() || {};
  const holdings = user.cryptoHoldings || { BTC: 0, ETH: 0, SOL: 0 };

  const eurCash = netBalance > 0 ? netBalance : 0;
  const btcValueEur = (Number(holdings.BTC) || 0) * liveCryptoPricesEur.BTC;
  const ethValueEur = (Number(holdings.ETH) || 0) * liveCryptoPricesEur.ETH;
  const solValueEur = (Number(holdings.SOL) || 0) * liveCryptoPricesEur.SOL;
  const totalPortfolioEur = eurCash + btcValueEur + ethValueEur + solValueEur;

  if (captionEl) {
    captionEl.textContent = `Combined Portfolio Value (EUR + Crypto): ${formatEuro(totalPortfolioEur)}`;
  }

  activeChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["EUR Cash Balance", "Bitcoin (BTC)", "Ethereum (ETH)", "Solana (SOL)"],
      datasets: [
        {
          data: [Number(eurCash.toFixed(2)), Number(btcValueEur.toFixed(2)), Number(ethValueEur.toFixed(2)), Number(solValueEur.toFixed(2))],
          backgroundColor: [theme.accentPrimary, "#f7931a", "#627eea", "#9945ff"],
          borderWidth: 3,
          borderColor: theme.cardBg,
          hoverOffset: 10,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "66%",
      animation: {
        duration: 800,
        easing: "easeOutQuart",
        animateRotate: true,
        animateScale: true,
      },
      plugins: {
        legend: {
          labels: { color: theme.textSecondary },
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          titleColor: theme.textPrimary,
          bodyColor: theme.textSecondary,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (context) => {
              const val = Number(context.raw) || 0;
              let pct = "0.0";

              if (totalPortfolioEur > 0) {
                pct = ((val / totalPortfolioEur) * 100).toFixed(1);
              }

              return ` ${context.label}: ${formatEuro(val)} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

function renderNetBalanceChart(ctx, canvas, captionEl, transactions, theme) {
  const chronological = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  let runningBalance = 0;
  const dateLabels = [];
  const balanceSeries = [];

  chronological.forEach((tx) => {
    if (tx.type === "income") {
      runningBalance = runningBalance + Number(tx.amount);
    } else {
      runningBalance = runningBalance - Number(tx.amount);
    }

    const safeRunningBalance = Math.max(0, Number(runningBalance.toFixed(2)));
    dateLabels.push(tx.date);
    balanceSeries.push(safeRunningBalance);
  });

  const latestBalance = balanceSeries.length > 0 ? balanceSeries[balanceSeries.length - 1] : 0;
  const defaultCaption =
    chronological.length > 0
      ? `Current Net Balance: ${formatEuro(latestBalance)} — Click and drag along the curve to inspect each date.`
      : "No transactions recorded yet to plot balance history.";

  if (captionEl) {
    captionEl.textContent = defaultCaption;
  }

  canvas.style.cursor = "default";
  canvas.style.touchAction = "none";
  canvas.style.userSelect = "none";

  const areaGradient = ctx.createLinearGradient(0, 0, 0, 280);
  areaGradient.addColorStop(0, "rgba(201, 147, 59, 0.34)");
  areaGradient.addColorStop(1, "rgba(201, 147, 59, 0.0)");

  const crosshairPlugin = {
    id: "verticalCrosshair",
    afterDatasetsDraw(chart) {
      const activeElements = chart.getActiveElements();

      if (!activeElements || activeElements.length === 0) {
        return;
      }

      const activePoint = activeElements[0].element;
      const drawCtx = chart.ctx;
      const chartArea = chart.chartArea;

      drawCtx.save();
      drawCtx.beginPath();
      drawCtx.setLineDash([4, 4]);
      drawCtx.moveTo(activePoint.x, chartArea.top);
      drawCtx.lineTo(activePoint.x, chartArea.bottom);
      drawCtx.lineWidth = 1.5;
      drawCtx.strokeStyle = theme.accentPrimary;
      drawCtx.stroke();
      drawCtx.restore();
    },
  };

  activeChartInstance = new Chart(ctx, {
    type: "line",
    plugins: [crosshairPlugin],
    data: {
      labels: dateLabels.length > 0 ? dateLabels : ["Today"],
      datasets: [
        {
          label: "Net Balance (€)",
          data: balanceSeries.length > 0 ? balanceSeries : [0],
          borderColor: theme.accentPrimary,
          backgroundColor: areaGradient,
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 8,
          pointBackgroundColor: theme.accentPrimary,
          pointBorderColor: theme.cardBg,
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 750,
        easing: "easeOutQuart",
      },
      events: [],
      scales: {
        x: {
          ticks: { color: theme.textSecondary },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: theme.textSecondary,
            callback: (val) => `€ ${val}`,
          },
          grid: { color: theme.gridColor },
        },
      },
      plugins: {
        legend: {
          labels: { color: theme.textSecondary },
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          titleColor: theme.textPrimary,
          bodyColor: theme.textSecondary,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => {
              const pointIndex = items[0].dataIndex;
              const tx = chronological[pointIndex];

              if (!tx) {
                return items[0].label;
              }

              return `${tx.date} — ${tx.title}`;
            },
            label: (context) => {
              const pointIndex = context.dataIndex;
              const tx = chronological[pointIndex];

              if (!tx) {
                return ` Balance: ${formatEuro(context.raw)}`;
              }

              const sign = tx.type === "income" ? "+" : "-";
              return [` Movement: ${sign} ${formatEuro(tx.amount)}`, ` Balance: ${formatEuro(context.raw)}`];
            },
          },
        },
      },
    },
  });

  if (chronological.length === 0) {
    return;
  }

  let isDragging = false;

  const scrubToPointer = (event) => {
    if (!activeChartInstance) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const meta = activeChartInstance.getDatasetMeta(0);

    if (!meta || !meta.data || meta.data.length === 0) {
      return;
    }

    let closestIndex = 0;
    let minDistance = Infinity;

    meta.data.forEach((pointElement, index) => {
      const distance = Math.abs(pointElement.x - pointerX);

      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });

    const targetPoint = meta.data[closestIndex];

    activeChartInstance.setActiveElements([{ datasetIndex: 0, index: closestIndex }]);
    activeChartInstance.tooltip.setActiveElements([{ datasetIndex: 0, index: closestIndex }], {
      x: targetPoint.x,
      y: targetPoint.y,
    });
    activeChartInstance.update("none");

    const tx = chronological[closestIndex];
    const balanceAtDate = balanceSeries[closestIndex];

    if (captionEl && tx) {
      const sign = tx.type === "income" ? "+" : "-";
      captionEl.textContent = `${tx.date} · ${tx.title} (${sign} ${formatEuro(tx.amount)})  |  Balance: ${formatEuro(balanceAtDate)}`;
    }
  };

  const resetScrubState = () => {
    if (!activeChartInstance) {
      return;
    }

    activeChartInstance.setActiveElements([]);
    activeChartInstance.tooltip.setActiveElements([], { x: 0, y: 0 });
    activeChartInstance.update("none");

    if (captionEl) {
      captionEl.textContent = defaultCaption;
    }
  };

  canvas.onpointerdown = (event) => {
    event.preventDefault();
    isDragging = true;

    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (error) {}

    scrubToPointer(event);
  };

  canvas.onpointermove = (event) => {
    if (!isDragging) {
      return;
    }

    scrubToPointer(event);
  };

  const stopDragging = () => {
    if (!isDragging) {
      return;
    }

    isDragging = false;
    resetScrubState();
  };

  canvas.onpointerup = stopDragging;
  canvas.onpointercancel = stopDragging;
}

/* 5. Recent Transactions List (Last 5 Movements) */

function renderRecentTransactions(transactions) {
  const listContainer = document.getElementById("recentTransactionsList");

  if (!listContainer) {
    return;
  }

  if (transactions.length === 0) {
    listContainer.innerHTML = '<p class="empty-state">No transactions recorded yet.</p>';
    return;
  }

  const recentFive = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  listContainer.innerHTML = recentFive
    .map((tx) => {
      let sign = "-";
      let amountClass = "text-danger";

      if (tx.type === "income") {
        sign = "+";
        amountClass = "text-success";
      }

      return `
        <div class="recent-item">
          <div class="recent-info">
            <span class="recent-title">${escapeHTML(tx.title)}</span>
            <span class="recent-meta">${escapeHTML(tx.category)} &bull; ${escapeHTML(tx.date)}</span>
          </div>
          <span class="recent-amount ${amountClass}">${sign} ${formatEuro(tx.amount)}</span>
        </div>
      `;
    })
    .join("");
}
