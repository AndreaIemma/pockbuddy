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

  const safeBudget = Number(user.monthlyBudget);
  const safeGoal = Number(user.savingsGoal);

  if (budgetInput) {
    budgetInput.value = !Number.isNaN(safeBudget) && safeBudget >= 0 ? safeBudget : 0;
  }

  if (goalInput) {
    goalInput.value = !Number.isNaN(safeGoal) && safeGoal >= 0 ? safeGoal : 0;
  }

  if (btcInput) {
    btcInput.value = formatCryptoInput(holdings.BTC);
  }

  if (ethInput) {
    ethInput.value = formatCryptoInput(holdings.ETH);
  }

  if (solInput) {
    solInput.value = formatCryptoInput(holdings.SOL);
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

    const oldEmail = currentUser.email;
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

    if (!isValidEmail(updatedEmail)) {
      errorEl.textContent = "Please enter a valid email address.";
      return;
    }

    if (Number.isNaN(monthlyBudget) || monthlyBudget < 0) {
      errorEl.textContent = "Monthly spending budget cannot be a negative number.";
      return;
    }

    if (Number.isNaN(savingsGoal) || savingsGoal < 0) {
      errorEl.textContent = "Savings target goal cannot be a negative number.";
      return;
    }

    if (Number.isNaN(btcAmount) || btcAmount < 0 || Number.isNaN(ethAmount) || ethAmount < 0 || Number.isNaN(solAmount) || solAmount < 0) {
      errorEl.textContent = "Crypto holdings cannot be negative numbers.";
      return;
    }

    if (!currentUser.isDemo && updatedEmail !== oldEmail) {
      const users = getUsers();
      const emailInUse = users.some((item) => item.email === updatedEmail);

      if (emailInUse) {
        errorEl.textContent = "This email address is already registered to another account.";
        return;
      }

      const migratedUsers = users.map((item) => {
        if (item.email === oldEmail) {
          return {
            ...item,
            email: updatedEmail,
          };
        }
        return item;
      });

      saveUsers(migratedUsers);
      migrateUserTransactions(oldEmail, updatedEmail);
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
    showToast("Profile settings and goals saved!");
  });
}

/* 4. Live Monthly Budget & Savings Goal Progress Bars */

function renderFinancialProgress(user) {
  const transactions = getTransactions();
  const currentMonthKey = getCurrentMonthKey();

  const totalIncome = transactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = transactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const rawBalance = Number((totalIncome - totalExpense).toFixed(2));
  const netBalance = Math.max(0, rawBalance);

  const monthlyIncome = Number(
    transactions
      .filter((tx) => tx.type === "income" && tx.date.slice(0, 7) === currentMonthKey)
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
      .toFixed(2),
  );

  const monthlyExpenses = Number(
    transactions
      .filter((tx) => tx.type === "expense" && tx.date.slice(0, 7) === currentMonthKey)
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
      .toFixed(2),
  );

  const rawBudget = Number(user.monthlyBudget);
  const rawGoal = Number(user.savingsGoal);
  const budgetLimit = !Number.isNaN(rawBudget) && rawBudget >= 0 ? rawBudget : 0;
  const savingsGoal = !Number.isNaN(rawGoal) && rawGoal >= 0 ? rawGoal : 0;

  updateBudgetProgressBar(monthlyExpenses, budgetLimit);
  updateSavingsGoalBar(netBalance, savingsGoal);
  updateSnapshotBoxes(monthlyIncome, monthlyExpenses, budgetLimit, netBalance);
  updateBudgetStatusBanner(monthlyExpenses, budgetLimit);
}

function updateBudgetProgressBar(monthlyExpenses, budgetLimit) {
  const percentLabel = document.getElementById("budgetPercentLabel");
  const progressBar = document.getElementById("budgetProgressBar");
  const progressFill = document.getElementById("budgetProgressFill");
  const metaText = document.getElementById("budgetMetaText");

  if (budgetLimit <= 0) {
    if (percentLabel) {
      percentLabel.textContent = "0%";
    }

    if (progressBar) {
      progressBar.setAttribute("aria-valuenow", "0");
    }

    if (progressFill) {
      progressFill.style.width = "0%";
      progressFill.classList.remove("is-warning", "is-danger");
    }

    if (metaText) {
      metaText.textContent = `${formatEuro(monthlyExpenses)} spent this month — no monthly budget limit set yet`;
    }

    return;
  }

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

  const positiveBalance = netBalance > 0 ? netBalance : 0;

  if (savingsGoal <= 0) {
    if (percentLabel) {
      percentLabel.textContent = "0%";
    }

    if (progressBar) {
      progressBar.setAttribute("aria-valuenow", "0");
    }

    if (progressFill) {
      progressFill.style.width = "0%";
    }

    if (metaText) {
      metaText.textContent = `${formatEuro(positiveBalance)} net balance — no savings target goal set yet`;
    }

    return;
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

function updateSnapshotBoxes(monthlyIncome, monthlyExpenses, budgetLimit, netBalance) {
  const remainingEl = document.getElementById("profileRemainingBudget");
  const balanceEl = document.getElementById("profileCurrentBalance");
  const monthlyIncomeEl = document.getElementById("profileMonthlyIncome");
  const savingsRateEl = document.getElementById("profileSavingsRate");

  const remainingBudget = budgetLimit > 0 ? Number((budgetLimit - monthlyExpenses).toFixed(2)) : 0;

  if (remainingEl) {
    remainingEl.textContent = formatEuro(remainingBudget);

    if (budgetLimit > 0 && remainingBudget < 0) {
      remainingEl.classList.add("text-danger");
    } else {
      remainingEl.classList.remove("text-danger");
    }
  }

  if (balanceEl) {
    balanceEl.textContent = formatEuro(netBalance);
    balanceEl.classList.remove("text-danger");
  }

  if (monthlyIncomeEl) {
    monthlyIncomeEl.textContent = formatEuro(monthlyIncome);
  }

  if (savingsRateEl) {
    let savingsRate = 0;

    if (monthlyIncome > 0) {
      const monthlySaved = monthlyIncome - monthlyExpenses;
      savingsRate = Math.max(0, Math.round((monthlySaved / monthlyIncome) * 100));
    }

    savingsRateEl.textContent = `${savingsRate}%`;
  }
}

function updateBudgetStatusBanner(monthlyExpenses, budgetLimit) {
  const bannerEl = document.getElementById("budgetStatusBanner");
  const textEl = document.getElementById("budgetStatusText");

  if (!bannerEl || !textEl) {
    return;
  }

  bannerEl.classList.remove("is-warning", "is-danger");

  if (budgetLimit <= 0) {
    textEl.textContent = "Set your monthly spending budget and savings goal on the left to start tracking your progress.";
    return;
  }

  const rawPercent = (monthlyExpenses / budgetLimit) * 100;
  const roundedPercent = Math.round(rawPercent);
  const remaining = Number((budgetLimit - monthlyExpenses).toFixed(2));

  if (monthlyExpenses === 0) {
    textEl.textContent = "No expenses recorded this month yet. Your full monthly budget is available.";
    return;
  }

  if (rawPercent >= 100) {
    bannerEl.classList.add("is-danger");

    if (remaining < 0) {
      textEl.textContent = `Over budget by ${formatEuro(Math.abs(remaining))} this month. Consider adjusting your cap or expenses.`;
    } else {
      textEl.textContent = "Monthly budget limit reached (100%). No spending allowance remaining this month.";
    }
    return;
  }

  if (rawPercent >= 75) {
    bannerEl.classList.add("is-warning");
    textEl.textContent = `Heads up — you have used ${roundedPercent}% of your monthly budget (${formatEuro(remaining)} left).`;
    return;
  }

  textEl.textContent = `On track — you still have ${formatEuro(remaining)} remaining in your monthly budget.`;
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

    const currentUser = getCurrentUser();
    const newTicket = {
      id: `ticket_${Date.now()}`,
      userName: currentUser ? currentUser.name : "Guest",
      userEmail: currentUser ? currentUser.email : "unknown",
      topic: topic,
      message: message,
      createdAt: new Date().toISOString(),
    };

    saveSupportTicket(newTicket);
    supportForm.reset();
    showToast(`Support request (${topic}) sent! We will reply shortly.`);
  });
}

/* 6. Email, Avatar Initials & Current Month Helpers */

function isValidEmail(email) {
  if (!email || email.includes(" ")) {
    return false;
  }

  const parts = email.split("@");

  if (parts.length !== 2) {
    return false;
  }

  const localPart = parts[0];
  const domainPart = parts[1];

  if (localPart.length < 1 || !domainPart.includes(".")) {
    return false;
  }

  if (domainPart.startsWith(".") || domainPart.endsWith(".")) {
    return false;
  }

  return true;
}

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

function formatCryptoInput(amount) {
  const safeNum = Number(amount);

  if (Number.isNaN(safeNum) || safeNum <= 0) {
    return "0";
  }

  return safeNum.toLocaleString("en-US", {
    useGrouping: false,
    maximumFractionDigits: 8,
  });
}
