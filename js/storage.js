/*
PockBuddy - Local Storage Manager (storage.js)
Local Storage Manager (storage.js)
Handles saving and loading users, active session, transactions,
UI theme and cached exchange rates in browser localStorage.
*/

/* 1. Configuration Constants & Initial Demo Data */

const STORAGE_KEYS = {
  USERS: "pockbuddy_users",
  SESSION: "pockbuddy_session",
  TRANSACTIONS: "pockbuddy_transactions",
  THEME: "pockbuddy_theme",
  ECB_RATE: "pockbuddy_ecb_rate",
  RATES_CACHE: "pockbuddy_rates_cache",
};

const DEFAULT_ECB_RATE = 2.5;

const DEFAULT_DEMO_TRANSACTIONS = [
  {
    id: "tx_demo_1",
    type: "income",
    title: "Monthly Salary",
    amount: 2450.0,
    category: "Salary",
    date: "2026-12-01",
  },
  {
    id: "tx_demo_2",
    type: "expense",
    title: "Apartment Rent",
    amount: 780.0,
    category: "Housing",
    date: "2026-12-03",
  },
  {
    id: "tx_demo_3",
    type: "expense",
    title: "Supermarket Groceries",
    amount: 145.5,
    category: "Food",
    date: "2026-12-05",
  },
  {
    id: "tx_demo_4",
    type: "income",
    title: "UI Design Freelance",
    amount: 420.0,
    category: "Salary",
    date: "2026-12-06",
  },
  {
    id: "tx_demo_5",
    type: "expense",
    title: "City Metro & Fuel",
    amount: 68.0,
    category: "Transport",
    date: "2026-12-08",
  },
  {
    id: "tx_demo_6",
    type: "expense",
    title: "Index ETF Savings",
    amount: 300.0,
    category: "Investments",
    date: "2026-12-09",
  },
  {
    id: "tx_demo_7",
    type: "expense",
    title: "Cinema & Dinner",
    amount: 54.0,
    category: "Leisure",
    date: "2026-12-10",
  },
];

/* 2. Helper Functions for Safe JSON Read & Write */

function readStorageJSON(key, fallbackValue) {
  try {
    const rawValue = localStorage.getItem(key);

    if (rawValue === null) {
      return fallbackValue;
    }

    const parsedData = JSON.parse(rawValue);
    return parsedData;
  } catch (error) {
    console.error("Error reading localStorage key:", key, error);
    return fallbackValue;
  }
}

function writeStorageJSON(key, value) {
  try {
    const jsonString = JSON.stringify(value);
    localStorage.setItem(key, jsonString);
  } catch (error) {
    console.error("Error saving localStorage key:", key, error);
  }
}

/* 3. User Accounts & Active Session */

function getUsers() {
  return readStorageJSON(STORAGE_KEYS.USERS, []);
}

function saveUsers(users) {
  writeStorageJSON(STORAGE_KEYS.USERS, users);
}

function getCurrentUser() {
  return readStorageJSON(STORAGE_KEYS.SESSION, null);
}

function setCurrentUser(user) {
  writeStorageJSON(STORAGE_KEYS.SESSION, user);

  if (!user || user.isDemo) {
    return;
  }

  const users = getUsers();

  const updatedUsers = users.map((item) => {
    if (item.email === user.email) {
      return user;
    }
    return item;
  });

  saveUsers(updatedUsers);
}

function clearCurrentUser() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

/* 4. Transactions Ledger Storage */

function getTransactions() {
  const existing = readStorageJSON(STORAGE_KEYS.TRANSACTIONS, null);

  if (existing === null) {
    writeStorageJSON(STORAGE_KEYS.TRANSACTIONS, DEFAULT_DEMO_TRANSACTIONS);
    return readStorageJSON(STORAGE_KEYS.TRANSACTIONS, []);
  }

  return existing;
}

function saveTransactions(transactions) {
  writeStorageJSON(STORAGE_KEYS.TRANSACTIONS, transactions);
}

/* 5. Theme & External API Cache */

function getSavedTheme() {
  const theme = localStorage.getItem(STORAGE_KEYS.THEME);

  if (theme === "light") {
    return "light";
  }

  return "dark";
}

function saveTheme(theme) {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

function getSavedEcbRate() {
  const savedRate = Number(localStorage.getItem(STORAGE_KEYS.ECB_RATE));

  if (savedRate > 0) {
    return savedRate;
  }

  return DEFAULT_ECB_RATE;
}

function saveEcbRate(rate) {
  localStorage.setItem(STORAGE_KEYS.ECB_RATE, String(rate));
}

function getCachedRates(baseCurrency) {
  const cache = readStorageJSON(STORAGE_KEYS.RATES_CACHE, {});

  if (cache[baseCurrency]) {
    return cache[baseCurrency];
  }

  return null;
}

function saveCachedRates(baseCurrency, ratesMap) {
  const cache = readStorageJSON(STORAGE_KEYS.RATES_CACHE, {});
  cache[baseCurrency] = ratesMap;
  writeStorageJSON(STORAGE_KEYS.RATES_CACHE, cache);
}
