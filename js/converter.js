/*
Currency & Crypto Converter Controller
Fetches live fiat and cryptocurrency exchange rates from Coinbase Public API v2,
supports instant recalculation, currency swapping, offline cache fallback and a live rates board.
*/

/* 1. Supported Currencies & Module State */

const SUPPORTED_CURRENCIES = [
  { code: "EUR", type: "Fiat" },
  { code: "USD", type: "Fiat" },
  { code: "GBP", type: "Fiat" },
  { code: "CHF", type: "Fiat" },
  { code: "JPY", type: "Fiat" },
  { code: "BTC", type: "Crypto" },
  { code: "ETH", type: "Crypto" },
  { code: "SOL", type: "Crypto" },
];

const CRYPTO_CODES = ["BTC", "ETH", "SOL"];

let activeBaseCurrency = "EUR";
let activeRatesMap = null;
let networkNoticeMessage = "";

document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return;
  }

  if (!currentUser.isDemo) {
    const amountInput = document.getElementById("convertAmount");
    if (amountInput) {
      amountInput.value = "";
    }
  }

  initConverterControls();
  await loadExchangeRates("EUR", false);
});

/* 2. Event Listeners & User Controls */

function initConverterControls() {
  const form = document.getElementById("converterForm");
  const amountInput = document.getElementById("convertAmount");
  const fromSelect = document.getElementById("fromCurrency");
  const toSelect = document.getElementById("toCurrency");
  const swapBtn = document.getElementById("swapCurrenciesBtn");
  const refreshBtn = document.getElementById("refreshRatesBtn");

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      updateConversionResult();
    });
  }

  if (amountInput) {
    amountInput.addEventListener("input", () => {
      updateConversionResult();
    });
  }

  if (fromSelect) {
    fromSelect.addEventListener("change", async () => {
      const selectedBase = fromSelect.value;
      await loadExchangeRates(selectedBase, false);
    });
  }

  if (toSelect) {
    toSelect.addEventListener("change", () => {
      updateConversionResult();
    });
  }

  if (swapBtn && fromSelect && toSelect) {
    swapBtn.addEventListener("click", async () => {
      const previousFrom = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = previousFrom;

      await loadExchangeRates(fromSelect.value, false);
    });
  }

  if (refreshBtn && fromSelect) {
    refreshBtn.addEventListener("click", async () => {
      await loadExchangeRates(fromSelect.value, true);
    });
  }
}

/* 3. Async Fetch from Coinbase Public API v2 with Cache Fallback */

async function loadExchangeRates(baseCurrency, showFeedbackToast) {
  const errorEl = document.getElementById("converterError");

  activeBaseCurrency = baseCurrency;
  networkNoticeMessage = "";
  setApiStatus("Updating...", "loading");

  if (errorEl) {
    errorEl.textContent = "";
  }

  const endpoint = `https://api.coinbase.com/v2/exchange-rates?currency=${baseCurrency}`;

  try {
    const response = await fetch(endpoint);

    if (!response.ok) {
      throw new Error("Exchange rates service unavailable");
    }

    const payload = await response.json();

    if (!payload || !payload.data || !payload.data.rates) {
      throw new Error("Invalid exchange rates payload");
    }

    activeRatesMap = payload.data.rates;
    saveCachedRates(baseCurrency, activeRatesMap);
    setApiStatus("Live Feed", "live");

    if (showFeedbackToast) {
      showToast(`Live ${baseCurrency} rates updated!`);
    }
  } catch (error) {
    const cachedMap = getCachedRates(baseCurrency);

    if (cachedMap) {
      activeRatesMap = cachedMap;
      networkNoticeMessage = "Network unavailable. Showing last saved rates.";
      setApiStatus("Offline Cache", "error");

      if (errorEl) {
        errorEl.textContent = networkNoticeMessage;
      }

      if (showFeedbackToast) {
        showToast("Offline mode: using cached exchange rates.");
      }
    } else {
      activeRatesMap = null;
      networkNoticeMessage = "Unable to fetch live rates. Please check your internet connection and try again.";
      setApiStatus("Offline", "error");

      if (errorEl) {
        errorEl.textContent = networkNoticeMessage;
      }

      if (showFeedbackToast) {
        showToast("Unable to refresh rates while offline.");
      }
    }
  }

  updateConversionResult();
  renderLiveRatesBoard();
}

/* 4. Instant Conversion Calculation & UI Updates */

function updateConversionResult() {
  const amountInput = document.getElementById("convertAmount");
  const fromSelect = document.getElementById("fromCurrency");
  const toSelect = document.getElementById("toCurrency");
  const errorEl = document.getElementById("converterError");
  const formulaEl = document.getElementById("conversionFormula");
  const outputEl = document.getElementById("conversionOutput");
  const unitRateEl = document.getElementById("conversionUnitRate");

  if (!amountInput || !fromSelect || !toSelect || !formulaEl || !outputEl || !unitRateEl) {
    return;
  }

  const rawInput = amountInput.value.trim();
  const fromCode = fromSelect.value;
  const toCode = toSelect.value;

  if (rawInput === "") {
    if (errorEl) {
      errorEl.textContent = networkNoticeMessage;
    }

    formulaEl.textContent = "Enter an amount to convert";
    outputEl.textContent = `-- ${toCode}`;

    if (activeRatesMap !== null) {
      const previewRate = fromCode === toCode ? 1 : Number(activeRatesMap[toCode]);

      if (!Number.isNaN(previewRate) && previewRate > 0) {
        unitRateEl.textContent = `1 ${fromCode} = ${formatCurrencyNumber(previewRate, toCode)} ${toCode}`;
        return;
      }
    }

    unitRateEl.textContent = `1 ${fromCode} = -- ${toCode}`;
    return;
  }

  const amount = Number(rawInput);

  if (Number.isNaN(amount) || amount < 0) {
    if (errorEl) {
      errorEl.textContent = "Please enter a valid positive amount.";
    }
    formulaEl.textContent = `-- ${fromCode} =`;
    outputEl.textContent = `-- ${toCode}`;
    unitRateEl.textContent = `1 ${fromCode} = -- ${toCode}`;
    return;
  }

  if (errorEl) {
    errorEl.textContent = networkNoticeMessage;
  }

  if (activeRatesMap === null) {
    formulaEl.textContent = `${formatCurrencyNumber(amount, fromCode)} ${fromCode} =`;
    outputEl.textContent = "Rate unavailable";
    unitRateEl.textContent = `1 ${fromCode} = -- ${toCode}`;
    return;
  }

  let rate = 1;

  if (fromCode !== toCode) {
    rate = Number(activeRatesMap[toCode]);
  }

  if (Number.isNaN(rate) || rate <= 0) {
    outputEl.textContent = "Rate unavailable";
    unitRateEl.textContent = `1 ${fromCode} = -- ${toCode}`;
    return;
  }

  const convertedAmount = amount * rate;

  formulaEl.textContent = `${formatCurrencyNumber(amount, fromCode)} ${fromCode} =`;
  outputEl.textContent = `${formatCurrencyNumber(convertedAmount, toCode)} ${toCode}`;
  unitRateEl.textContent = `1 ${fromCode} = ${formatCurrencyNumber(rate, toCode)} ${toCode}`;
}

function renderLiveRatesBoard() {
  const baseLabelEl = document.getElementById("baseCurrencyLabel");
  const boardEl = document.getElementById("liveRatesBoard");

  if (baseLabelEl) {
    baseLabelEl.textContent = `Base: 1 ${activeBaseCurrency}`;
  }

  if (!boardEl) {
    return;
  }

  if (activeRatesMap === null) {
    boardEl.innerHTML = '<p class="empty-state">Exchange rates unavailable while offline.</p>';
    return;
  }

  const targetCurrencies = SUPPORTED_CURRENCIES.filter((item) => item.code !== activeBaseCurrency);

  boardEl.innerHTML = targetCurrencies
    .map((item) => {
      const rateValue = Number(activeRatesMap[item.code]);
      let formattedRate = "--";

      if (!Number.isNaN(rateValue) && rateValue > 0) {
        formattedRate = formatCurrencyNumber(rateValue, item.code);
      }

      return `
        <div class="rate-tile">
          <div class="rate-tile-header">
            <span class="rate-code">${escapeHTML(item.code)}</span>
            <span class="rate-type-tag">${escapeHTML(item.type)}</span>
          </div>
          <span class="rate-value">${escapeHTML(formattedRate)} ${escapeHTML(item.code)}</span>
        </div>
      `;
    })
    .join("");
}

/* 5. Status Pill & Smart Number Formatting Helpers */

function setApiStatus(label, state) {
  const statusEl = document.getElementById("converterStatus");

  if (!statusEl) {
    return;
  }

  statusEl.textContent = label;
  statusEl.classList.remove("is-loading", "is-error");

  if (state === "loading") {
    statusEl.classList.add("is-loading");
  } else if (state === "error") {
    statusEl.classList.add("is-error");
  }
}

function formatCurrencyNumber(value, currencyCode) {
  const numericValue = Number(value);
  const isCrypto = CRYPTO_CODES.includes(currencyCode);

  if (isCrypto) {
    if (numericValue > 0 && numericValue < 1) {
      return numericValue.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 8,
      });
    }

    return numericValue.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    });
  }

  if (numericValue > 0 && numericValue < 0.05) {
    return numericValue.toLocaleString("en-US", {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    });
  }

  return numericValue.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
