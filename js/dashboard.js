/*
Financial Dashboard Controller
Computes KPI totals with Array.reduce(), fetches live ECB feed and Coinbase rates,
renders a 4-view Chart.js canvas and displays the 5 most recent transactions.
 */

/* 1. Chart State, Crypto Defaults & Dashboard Setup */

let activeChartInstance = null;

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

  const transactions = getTransactions();
  const metrics = calculateFinancialMetrics(transactions);

  renderMainKpiCards(metrics);
  renderRecentTransactions(transactions);
  initChartSegmentedControl(transactions, metrics.netBalance);
  renderChartByView("monthly", transactions, metrics.netBalance);

  await loadLiveEcbInterest(metrics.netBalance);
  await loadLiveCryptoPricesForPortfolio();
});

/* 2. KPI Calculations */

function calculateFinancialMetrics(transactions) {
  const totalIncome = transactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = transactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const netBalance = totalIncome - totalExpense;

  return {
    totalIncome: totalIncome,
    totalExpense: totalExpense,
    netBalance: netBalance,
  };
}

function renderMainKpiCards(metrics) {
  const balanceEl = document.getElementById("kpiBalance");
  const incomeEl = document.getElementById("kpiIncome");
  const expenseEl = document.getElementById("kpiExpenses");

  if (balanceEl) {
    balanceEl.textContent = formatEuro(metrics.netBalance);
  }

  if (incomeEl) {
    incomeEl.textContent = formatEuro(metrics.totalIncome);
  }

  if (expenseEl) {
    expenseEl.textContent = formatEuro(metrics.totalExpense);
  }
}

/* 3. Async Fetch: Live ECB Reference Feed & Daily Interest Yield */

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

  let positiveBalance = 0;

  if (netBalance > 0) {
    positiveBalance = netBalance;
  }

  const dailyInterest = positiveBalance * (appliedRate / 100 / 365);

  if (dailyInterestEl) {
    dailyInterestEl.textContent = `€ + ${dailyInterest.toFixed(2)} / day`;
  }

  if (ecbRateMetaEl) {
    ecbRateMetaEl.textContent = `${sourceLabel}: ${appliedRate.toFixed(2)}% `;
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
    }
  } catch (error) {}
}

/* 4. Chart.js 4-View Segmented Control & Dynamic Renderer */

function initChartSegmentedControl(transactions, netBalance) {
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
      renderChartByView(selectedView, transactions, netBalance);
    });
  });
}

function renderChartByView(view, transactions, netBalance) {
  const canvas = document.getElementById("cashFlowChart");
  const captionEl = document.getElementById("chartCaption");

  if (!canvas || !window.Chart) {
    return;
  }

  if (activeChartInstance) {
    activeChartInstance.destroy();
  }

  const ctx = canvas.getContext("2d");

  if (view === "monthly") {
    renderMonthlyChart(ctx, captionEl, transactions);
    return;
  }

  if (view === "categories") {
    renderCategoriesChart(ctx, captionEl, transactions);
    return;
  }

  if (view === "portfolio") {
    renderPortfolioChart(ctx, captionEl, netBalance);
    return;
  }

  renderNetBalanceChart(ctx, captionEl, transactions);
}

function renderMonthlyChart(ctx, captionEl, transactions) {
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
          backgroundColor: "#22c55e",
          borderRadius: 6,
        },
        {
          label: "Expenses (€)",
          data: expenseSeries.length > 0 ? expenseSeries : [0],
          backgroundColor: "#ef4444",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });
}

function renderCategoriesChart(ctx, captionEl, transactions) {
  const categoryTotals = {};

  transactions
    .filter((tx) => tx.type === "expense")
    .forEach((tx) => {
      const currentTotal = categoryTotals[tx.category] || 0;
      categoryTotals[tx.category] = currentTotal + Number(tx.amount);
    });

  const labels = Object.keys(categoryTotals);
  const values = Object.values(categoryTotals);

  if (captionEl) {
    captionEl.textContent = "Breakdown of total expenses by spending category.";
  }

  activeChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels.length > 0 ? labels : ["No Expenses"],
      datasets: [
        {
          label: "Spent (€)",
          data: values.length > 0 ? values : [0],
          backgroundColor: "#ef4444",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });
}

function renderPortfolioChart(ctx, captionEl, netBalance) {
  const user = getCurrentUser() || {};
  const holdings = user.cryptoHoldings || { BTC: 0, ETH: 0, SOL: 0 };

  let eurCash = 0;

  if (netBalance > 0) {
    eurCash = netBalance;
  }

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
          backgroundColor: ["#c9933b", "#f7931a", "#627eea", "#9945ff"],
          borderWidth: 3,
          borderColor: "#16161a",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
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

function renderNetBalanceChart(ctx, captionEl, transactions) {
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

    dateLabels.push(tx.date);
    balanceSeries.push(Number(runningBalance.toFixed(2)));
  });

  if (captionEl) {
    captionEl.textContent = "Cumulative net balance progression over recorded dates.";
  }

  activeChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: dateLabels.length > 0 ? dateLabels : ["Today"],
      datasets: [
        {
          label: "Cumulative Net Balance (€)",
          data: balanceSeries.length > 0 ? balanceSeries : [0],
          borderColor: "#c9933b",
          backgroundColor: "rgba(201, 147, 59, 0.16)",
          fill: true,
          tension: 0.35,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });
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
