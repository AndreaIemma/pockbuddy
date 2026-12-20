/*
Local Storage Manager
Handles saving and loading users, active session, transactions,
UI theme, support tickets and cached exchange rates in browser localStorage.
*/

/* 1. Configuration Constants & Initial Demo Data */

const STORAGE_KEYS = {
  USERS: "pockbuddy_users",
  SESSION: "pockbuddy_session",
  TRANSACTIONS: "pockbuddy_transactions",
  THEME: "pockbuddy_theme",
  ECB_RATE: "pockbuddy_ecb_rate",
  RATES_CACHE: "pockbuddy_rates_cache",
  SUPPORT_TICKETS: "pockbuddy_support_tickets",
};

const DEFAULT_ECB_RATE = 2.5;

function createDemoTransactions() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const prefix = `${year}-${month}`;

  return [
    {
      id: "tx_demo_1",
      type: "income",
      title: "Monthly Salary",
      amount: 2450.0,
      category: "Salary",
      date: `${prefix}-01`,
    },
    {
      id: "tx_demo_2",
      type: "expense",
      title: "Apartment Rent",
      amount: 780.0,
      category: "Housing",
      date: `${prefix}-03`,
    },
    {
      id: "tx_demo_3",
      type: "expense",
      title: "Supermarket Groceries",
      amount: 145.5,
      category: "Food",
      date: `${prefix}-05`,
    },
    {
      id: "tx_demo_4",
      type: "income",
      title: "UI Design Freelance",
      amount: 420.0,
      category: "Salary",
      date: `${prefix}-06`,
    },
    {
      id: "tx_demo_5",
      type: "expense",
      title: "City Metro & Fuel",
      amount: 68.0,
      category: "Transport",
      date: `${prefix}-08`,
    },
    {
      id: "tx_demo_6",
      type: "expense",
      title: "Index ETF Savings",
      amount: 300.0,
      category: "Investments",
      date: `${prefix}-09`,
    },
    {
      id: "tx_demo_7",
      type: "expense",
      title: "Cinema & Dinner",
      amount: 54.0,
      category: "Leisure",
      date: `${prefix}-10`,
    },
  ];
}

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

function getTransactionsKey() {
  const currentUser = getCurrentUser();

  if (currentUser && currentUser.email) {
    return `${STORAGE_KEYS.TRANSACTIONS}_${currentUser.email}`;
  }

  return STORAGE_KEYS.TRANSACTIONS;
}

function getTransactions() {
  const key = getTransactionsKey();
  const currentUser = getCurrentUser();
  const existing = readStorageJSON(key, null);

  if (existing === null) {
    if (currentUser && currentUser.isDemo) {
      const demoTransactions = createDemoTransactions();
      writeStorageJSON(key, demoTransactions);
      return demoTransactions;
    }

    return [];
  }

  return existing;
}

function saveTransactions(transactions) {
  const key = getTransactionsKey();
  writeStorageJSON(key, transactions);
}

function migrateUserTransactions(oldEmail, newEmail) {
  if (!oldEmail || !newEmail || oldEmail === newEmail) {
    return;
  }

  const oldKey = `${STORAGE_KEYS.TRANSACTIONS}_${oldEmail}`;
  const newKey = `${STORAGE_KEYS.TRANSACTIONS}_${newEmail}`;
  const existing = readStorageJSON(oldKey, null);

  if (existing !== null) {
    writeStorageJSON(newKey, existing);
    localStorage.removeItem(oldKey);
  }
}

function createDemoUser() {
  return {
    name: "Demo Investor",
    email: "demo@pockbuddy.io",
    dob: "1998-05-15",
    monthlyBudget: 1800,
    savingsGoal: 12000,
    cryptoHoldings: {
      BTC: 0.035,
      ETH: 0.65,
      SOL: 6.0,
    },
    isDemo: true,
  };
}

function resetDemoUser() {
  writeStorageJSON(STORAGE_KEYS.SESSION, createDemoUser());
}

function resetDemoTransactions() {
  const demoKey = `${STORAGE_KEYS.TRANSACTIONS}_demo@pockbuddy.io`;
  writeStorageJSON(demoKey, createDemoTransactions());
}

function resetDemoOnReload() {
  const currentUser = getCurrentUser();

  if (!currentUser || !currentUser.isDemo) {
    return;
  }

  const navEntries = performance.getEntriesByType("navigation");
  const isReload = navEntries.length > 0 && navEntries[0].type === "reload";

  if (isReload) {
    resetDemoUser();
    resetDemoTransactions();
  }
}

resetDemoOnReload();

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

/* 6. Support Tickets Storage */

function getSupportTickets() {
  return readStorageJSON(STORAGE_KEYS.SUPPORT_TICKETS, []);
}

function saveSupportTicket(ticket) {
  const tickets = getSupportTickets();
  tickets.push(ticket);
  writeStorageJSON(STORAGE_KEYS.SUPPORT_TICKETS, tickets);
}
