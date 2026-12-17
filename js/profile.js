/*
Profile, Financial Goals & Support Controller
Manages user identity updates, monthly budget and savings goal progress bars,
crypto portfolio holdings synced with the dashboard and the Contact Us form.
 */

/* 1. Startup & Page Initialization */

document.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return;
  }

  populateProfileUI(currentUser);
  renderFinancialProgress(currentUser);
  initProfileForm();
  initSupportForm();
});

/* 2. User Identity & Form Population */

function populateProfileUI(user) {
  const accountBadgeEl = document.getElementById("profileAccountBadge");
  const avatarEl = document.getElementById("profileAvatar");
  const displayNameEl = document.getElementById("profileDisplayName");
  const displayEmailEl = document.getElementById("profileDisplayEmail");

  const nameInput = document.getElementById("profileName");
  const emailInput = document.getElementById("profileEmail");
  const budgetInput = document.getElementById("profileBudget");
  const goalInput = document.getElementById("profileGoal");
  const btcInput = document.getElementById("profileBtc");
  const ethInput = document.getElementById("profileEth");
  const solInput = document.getElementById("profileSol");

  const holdings = user.cryptoHoldings || { BTC: 0, ETH: 0, SOL: 0 };

  if (accountBadgeEl) {
    if (user.isDemo) {
      accountBadgeEl.textContent = "Demo Explorer Account";
    } else {
      accountBadgeEl.textContent = "Verified 18+ Account";
    }
  }

  if (avatarEl) {
    avatarEl.textContent = getUserInitials(user.name);
  }

  if (displayNameEl) {
    displayNameEl.textContent = user.name;
  }

  if (displayEmailEl) {
    displayEmailEl.textContent = user.email;
  }

  if (nameInput) {
    nameInput.value = user.name || "";

    if (user.isDemo) {
      nameInput.setAttribute("readonly", "");
    } else {
      nameInput.removeAttribute("readonly");
    }
  }

  if (emailInput) {
    emailInput.value = user.email || "";

    if (user.isDemo) {
      emailInput.setAttribute("readonly", "");
    } else {
      emailInput.removeAttribute("readonly");
    }
  }

  if (budgetInput) {
    budgetInput.value = Number(user.monthlyBudget) || 1500;
  }

  if (goalInput) {
    goalInput.value = Number(user.savingsGoal) || 10000;
  }

  if (btcInput) {
    btcInput.value = Number(holdings.BTC) || 0;
  }

  if (ethInput) {
    ethInput.value = Number(holdings.ETH) || 0;
  }

  if (solInput) {
    solInput.value = Number(holdings.SOL) || 0;
  }
}

/* 3. Profile, Budget & Crypto Holdings Form Validation */

function initProfileForm() {
  const form = document.getElementById("profileForm");
  const nameInput = document.getElementById("profileName");
  const emailInput = document.getElementById("profileEmail");
  const budgetInput = document.getElementById("profileBudget");
  const goalInput = document.getElementById("profileGoal");
  const btcInput = document.getElementById("profileBtc");
  const ethInput = document.getElementById("profileEth");
  const solInput = document.getElementById("profileSol");
  const errorEl = document.getElementById("profileFormError");

  if (!form || !nameInput || !emailInput || !budgetInput || !goalInput || !btcInput || !ethInput || !solInput || !errorEl) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.textContent = "";

    const currentUser = getCurrentUser();

    if (!currentUser) {
      return;
    }

    const updatedName = currentUser.isDemo ? currentUser.name : nameInput.value.trim();
    const updatedEmail = currentUser.isDemo ? currentUser.email : emailInput.value.trim().toLowerCase();
    const monthlyBudget = Number(budgetInput.value);
    const savingsGoal = Number(goalInput.value);
    const btcAmount = Number(btcInput.value);
    const ethAmount = Number(ethInput.value);
    const solAmount = Number(solInput.value);

    if (updatedName.length < 2) {
      errorEl.textContent = "Please enter a display name (at least 2 characters).";
      return;
    }

    if (!updatedEmail.includes("@") || !updatedEmail.includes(".")) {
      errorEl.textContent = "Please enter a valid email address.";
      return;
    }

    if (Number.isNaN(monthlyBudget) || monthlyBudget < 10) {
      errorEl.textContent = "Monthly spending budget must be at least € 10.";
      return;
    }

    if (Number.isNaN(savingsGoal) || savingsGoal < 10) {
      errorEl.textContent = "Savings target goal must be at least € 10.";
      return;
    }

    if (Number.isNaN(btcAmount) || btcAmount < 0 || Number.isNaN(ethAmount) || ethAmount < 0 || Number.isNaN(solAmount) || solAmount < 0) {
      errorEl.textContent = "Crypto holdings cannot be negative numbers.";
      return;
    }

    if (!currentUser.isDemo && updatedEmail !== currentUser.email) {
      const users = getUsers();
      const emailInUse = users.some((item) => item.email === updatedEmail);

      if (emailInUse) {
        errorEl.textContent = "This email address is already registered to another account.";
        return;
      }

      const migratedUsers = users.map((item) => {
        if (item.email === currentUser.email) {
          return {
            ...item,
            email: updatedEmail,
          };
        }
        return item;
      });

      saveUsers(migratedUsers);
    }

    const updatedUser = {
      ...currentUser,
      name: updatedName,
      email: updatedEmail,
      monthlyBudget: monthlyBudget,
      savingsGoal: savingsGoal,
      cryptoHoldings: {
        BTC: btcAmount,
        ETH: ethAmount,
        SOL: solAmount,
      },
    };

    setCurrentUser(updatedUser);
    populateProfileUI(updatedUser);
    renderFinancialProgress(updatedUser);
    showToast("Profile settings and goals saved!", "success");
  });
}

/* 4. Live Monthly Budget & Savings Goal Progress Bars */

function renderFinancialProgress(user) {
  const transactions = getTransactions();
  const currentMonthKey = getCurrentMonthKey();

  const totalIncome = transactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = transactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const netBalance = totalIncome - totalExpense;

  const monthlyExpenses = transactions
    .filter((tx) => tx.type === "expense" && tx.date.slice(0, 7) === currentMonthKey)
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const budgetLimit = Number(user.monthlyBudget) || 1500;
  const savingsGoal = Number(user.savingsGoal) || 10000;

  updateBudgetProgressBar(monthlyExpenses, budgetLimit);
  updateSavingsGoalBar(netBalance, savingsGoal);
  updateSnapshotBoxes(monthlyExpenses, budgetLimit, netBalance);
}

function updateBudgetProgressBar(monthlyExpenses, budgetLimit) {
  const percentLabel = document.getElementById("budgetPercentLabel");
  const progressBar = document.getElementById("budgetProgressBar");
  const progressFill = document.getElementById("budgetProgressFill");
  const metaText = document.getElementById("budgetMetaText");

  const rawPercent = (monthlyExpenses / budgetLimit) * 100;
  const roundedPercent = Math.round(rawPercent);
  const barWidth = Math.min(rawPercent, 100);

  if (percentLabel) {
    percentLabel.textContent = `${roundedPercent}%`;
  }

  if (progressBar) {
    progressBar.setAttribute("aria-valuenow", String(Math.min(roundedPercent, 100)));
  }

  if (progressFill) {
    progressFill.style.width = `${barWidth}%`;
    progressFill.classList.remove("is-warning", "is-danger");

    if (rawPercent >= 100) {
      progressFill.classList.add("is-danger");
    } else if (rawPercent >= 75) {
      progressFill.classList.add("is-warning");
    }
  }

  if (metaText) {
    metaText.textContent = `${formatEuro(monthlyExpenses)} spent this month of ${formatEuro(budgetLimit)} limit`;
  }
}

function updateSavingsGoalBar(netBalance, savingsGoal) {
  const percentLabel = document.getElementById("goalPercentLabel");
  const progressBar = document.getElementById("goalProgressBar");
  const progressFill = document.getElementById("goalProgressFill");
  const metaText = document.getElementById("goalMetaText");

  let positiveBalance = 0;

  if (netBalance > 0) {
    positiveBalance = netBalance;
  }

  const rawPercent = (positiveBalance / savingsGoal) * 100;
  const roundedPercent = Math.round(rawPercent);
  const barWidth = Math.min(rawPercent, 100);

  if (percentLabel) {
    percentLabel.textContent = `${roundedPercent}%`;
  }

  if (progressBar) {
    progressBar.setAttribute("aria-valuenow", String(Math.min(roundedPercent, 100)));
  }

  if (progressFill) {
    progressFill.style.width = `${barWidth}%`;
  }

  if (metaText) {
    metaText.textContent = `${formatEuro(positiveBalance)} net balance toward ${formatEuro(savingsGoal)} goal`;
  }
}

function updateSnapshotBoxes(monthlyExpenses, budgetLimit, netBalance) {
  const remainingEl = document.getElementById("profileRemainingBudget");
  const balanceEl = document.getElementById("profileCurrentBalance");

  const remainingBudget = budgetLimit - monthlyExpenses;

  if (remainingEl) {
    remainingEl.textContent = formatEuro(remainingBudget);

    if (remainingBudget < 0) {
      remainingEl.classList.add("text-danger");
    } else {
      remainingEl.classList.remove("text-danger");
    }
  }

  if (balanceEl) {
    balanceEl.textContent = formatEuro(netBalance);

    if (netBalance < 0) {
      balanceEl.classList.add("text-danger");
    } else {
      balanceEl.classList.remove("text-danger");
    }
  }
}

/* 5. Customer Support Form (Contact Us) */

function initSupportForm() {
  const supportForm = document.getElementById("supportForm");
  const topicSelect = document.getElementById("supportTopic");
  const messageInput = document.getElementById("supportMessage");
  const errorEl = document.getElementById("supportFormError");

  if (!supportForm || !topicSelect || !messageInput || !errorEl) {
    return;
  }

  supportForm.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.textContent = "";

    const topic = topicSelect.value;
    const message = messageInput.value.trim();

    if (message.length < 10) {
      errorEl.textContent = "Please write a message of at least 10 characters so we can assist you.";
      return;
    }

    supportForm.reset();
    showToast(`Support request (${topic}) sent! We will reply shortly.`, "success");
  });
}

/* 6. Avatar Initials & Current Month Helpers */

function getUserInitials(fullName) {
  if (!fullName) {
    return "PB";
  }

  const parts = fullName
    .trim()
    .split(" ")
    .filter((word) => word !== "");

  if (parts.length === 0) {
    return "PB";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const firstInitial = parts[0][0];
  const lastInitial = parts[parts.length - 1][0];
  return `${firstInitial}${lastInitial}`.toUpperCase();
}

function getCurrentMonthKey() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}
