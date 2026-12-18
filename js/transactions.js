/*
Transactions Ledger Controller
Manages full CRUD operations (Create, Read, Update, Delete),
live search, category/type filtering, sorting and net balance updates.
*/

/* 1. Initial Setup & Event Listeners */

document.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return;
  }

  setDefaultFormDate();
  initTransactionForm();
  initFilterControls();
  initTableRowActions();
  renderTransactionsLedger();
});

/* 2. Form Initialization, Create & Update (CRUD) */

function initTransactionForm() {
  const form = document.getElementById("transactionForm");
  const editIdInput = document.getElementById("txEditId");
  const typeSelect = document.getElementById("txType");
  const titleInput = document.getElementById("txTitle");
  const amountInput = document.getElementById("txAmount");
  const categorySelect = document.getElementById("txCategory");
  const dateInput = document.getElementById("txDate");
  const errorEl = document.getElementById("txFormError");
  const cancelEditBtn = document.getElementById("txCancelEditBtn");

  if (!form || !editIdInput || !typeSelect || !titleInput || !amountInput || !categorySelect || !dateInput || !errorEl) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.textContent = "";

    const type = typeSelect.value;
    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categorySelect.value;
    const date = dateInput.value;
    const editingId = editIdInput.value;

    if (title.length < 2) {
      errorEl.textContent = "Please enter a description (at least 2 characters).";
      return;
    }

    if (Number.isNaN(amount) || amount <= 0) {
      errorEl.textContent = "Please enter a valid amount greater than 0.";
      return;
    }

    const roundedAmount = Number(amount.toFixed(2));

    if (roundedAmount < 0.01) {
      errorEl.textContent = "Please enter an amount of at least € 0.01.";
      return;
    }

    if (!date) {
      errorEl.textContent = "Please select a transaction date.";
      return;
    }

    const transactions = getTransactions();

    if (type === "expense") {
      const currentIncome = transactions.filter((tx) => tx.type === "income" && tx.id !== editingId).reduce((sum, tx) => sum + Number(tx.amount), 0);

      const currentExpense = transactions.filter((tx) => tx.type === "expense" && tx.id !== editingId).reduce((sum, tx) => sum + Number(tx.amount), 0);

      const availableBalance = Number((currentIncome - currentExpense).toFixed(2));

      if (roundedAmount > availableBalance) {
        if (availableBalance <= 0) {
          errorEl.textContent = "Insufficient balance. Available funds: € 0.00. Add an income first.";
        } else {
          errorEl.textContent = `Insufficient balance. Available funds: ${formatEuro(availableBalance)}.`;
        }
        return;
      }
    }

    if (editingId !== "") {
      const updatedTransactions = transactions.map((item) => {
        if (item.id === editingId) {
          return {
            id: item.id,
            type: type,
            title: title,
            amount: roundedAmount,
            category: category,
            date: date,
          };
        }
        return item;
      });

      saveTransactions(updatedTransactions);
      resetTransactionForm();
      renderTransactionsLedger();
      showToast("Transaction updated successfully!", "success");
      return;
    }

    const newTransaction = {
      id: `tx_${Date.now()}`,
      type: type,
      title: title,
      amount: roundedAmount,
      category: category,
      date: date,
    };

    transactions.push(newTransaction);
    saveTransactions(transactions);
    resetTransactionForm();
    renderTransactionsLedger();
    showToast("Transaction saved to your ledger!", "success");
  });

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener("click", () => {
      resetTransactionForm();
    });
  }
}

function startEditTransaction(txId) {
  const transactions = getTransactions();
  const targetTx = transactions.find((item) => item.id === txId);

  if (!targetTx) {
    return;
  }

  const formHeading = document.getElementById("txFormHeading");
  const editIdInput = document.getElementById("txEditId");
  const typeSelect = document.getElementById("txType");
  const titleInput = document.getElementById("txTitle");
  const amountInput = document.getElementById("txAmount");
  const categorySelect = document.getElementById("txCategory");
  const dateInput = document.getElementById("txDate");
  const errorEl = document.getElementById("txFormError");
  const submitBtn = document.getElementById("txSubmitBtn");
  const cancelEditBtn = document.getElementById("txCancelEditBtn");

  editIdInput.value = targetTx.id;
  typeSelect.value = targetTx.type;
  titleInput.value = targetTx.title;
  amountInput.value = targetTx.amount;
  categorySelect.value = targetTx.category;
  dateInput.value = targetTx.date;

  if (errorEl) {
    errorEl.textContent = "";
  }

  if (formHeading) {
    formHeading.textContent = "Edit Transaction";
  }

  if (submitBtn) {
    const labelSpan = submitBtn.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent = "Update Transaction";
    }
  }

  if (cancelEditBtn) {
    cancelEditBtn.classList.remove("hidden");
  }

  titleInput.focus();
}

function deleteTransaction(txId) {
  openConfirmDialog("Are you sure you want to delete this transaction?", () => {
    const transactions = getTransactions();
    const remainingTransactions = transactions.filter((item) => item.id !== txId);

    saveTransactions(remainingTransactions);

    const editIdInput = document.getElementById("txEditId");
    if (editIdInput && editIdInput.value === txId) {
      resetTransactionForm();
    }

    renderTransactionsLedger();
    showToast("Transaction removed.", "info");
  });
}

function resetTransactionForm() {
  const form = document.getElementById("transactionForm");
  const formHeading = document.getElementById("txFormHeading");
  const editIdInput = document.getElementById("txEditId");
  const errorEl = document.getElementById("txFormError");
  const submitBtn = document.getElementById("txSubmitBtn");
  const cancelEditBtn = document.getElementById("txCancelEditBtn");

  if (form) {
    form.reset();
  }

  if (editIdInput) {
    editIdInput.value = "";
  }

  if (errorEl) {
    errorEl.textContent = "";
  }

  if (formHeading) {
    formHeading.textContent = "New Transaction";
  }

  if (submitBtn) {
    const labelSpan = submitBtn.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent = "Save Transaction";
    }
  }

  if (cancelEditBtn) {
    cancelEditBtn.classList.add("hidden");
  }

  setDefaultFormDate();
}

/* 3. Search, Filter, Sort & Table Row Event Handling */

function initFilterControls() {
  const searchInput = document.getElementById("txSearchInput");
  const typeFilter = document.getElementById("txFilterType");
  const categoryFilter = document.getElementById("txFilterCategory");
  const sortSelect = document.getElementById("txSortBy");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderTransactionsLedger();
    });
  }

  if (typeFilter) {
    typeFilter.addEventListener("change", () => {
      renderTransactionsLedger();
    });
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", () => {
      renderTransactionsLedger();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      renderTransactionsLedger();
    });
  }
}

function initTableRowActions() {
  const tableBody = document.getElementById("txTableBody");

  if (!tableBody) {
    return;
  }

  tableBody.addEventListener("click", (event) => {
    const actionBtn = event.target.closest("button[data-action]");

    if (!actionBtn) {
      return;
    }

    const action = actionBtn.getAttribute("data-action");
    const txId = actionBtn.getAttribute("data-id");

    if (action === "edit") {
      startEditTransaction(txId);
    } else if (action === "delete") {
      deleteTransaction(txId);
    }
  });
}

/* 4. Ledger Rendering & Net Balance Summary */

function renderTransactionsLedger() {
  const transactions = getTransactions();
  updateNetBalancePill(transactions);

  const searchInput = document.getElementById("txSearchInput");
  const typeFilter = document.getElementById("txFilterType");
  const categoryFilter = document.getElementById("txFilterCategory");
  const sortSelect = document.getElementById("txSortBy");
  const countLabel = document.getElementById("txCountLabel");
  const tableBody = document.getElementById("txTableBody");
  const emptyState = document.getElementById("txEmptyState");

  if (!tableBody) {
    return;
  }

  let searchQuery = "";
  if (searchInput) {
    searchQuery = searchInput.value.trim().toLowerCase();
  }

  let selectedType = "all";
  if (typeFilter) {
    selectedType = typeFilter.value;
  }

  let selectedCategory = "all";
  if (categoryFilter) {
    selectedCategory = categoryFilter.value;
  }

  let sortBy = "date-desc";
  if (sortSelect) {
    sortBy = sortSelect.value;
  }

  const filteredList = transactions.filter((tx) => {
    const matchesSearch = tx.title.toLowerCase().includes(searchQuery);
    const matchesType = selectedType === "all" || tx.type === selectedType;
    const matchesCategory = selectedCategory === "all" || tx.category === selectedCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  const sortedList = [...filteredList].sort((a, b) => {
    if (sortBy === "date-asc") {
      return a.date.localeCompare(b.date);
    }

    if (sortBy === "amount-desc") {
      return Number(b.amount) - Number(a.amount);
    }

    if (sortBy === "amount-asc") {
      return Number(a.amount) - Number(b.amount);
    }

    return b.date.localeCompare(a.date);
  });

  if (countLabel) {
    if (sortedList.length === 1) {
      countLabel.textContent = "1 transaction";
    } else {
      countLabel.textContent = `${sortedList.length} transactions`;
    }
  }

  if (sortedList.length === 0) {
    tableBody.innerHTML = "";

    if (emptyState) {
      emptyState.classList.remove("hidden");
    }
    return;
  }

  if (emptyState) {
    emptyState.classList.add("hidden");
  }

  tableBody.innerHTML = sortedList
    .map((tx) => {
      let sign = "-";
      let amountClass = "text-danger";

      if (tx.type === "income") {
        sign = "+";
        amountClass = "text-success";
      }

      return `
        <tr>
          <td>${escapeHTML(tx.date)}</td>
          <td>${escapeHTML(tx.title)}</td>
          <td><span class="category-badge">${escapeHTML(tx.category)}</span></td>
          <td class="tx-amount ${amountClass}">${sign} ${formatEuro(tx.amount)}</td>
          <td class="text-right">
            <div class="tx-actions">
              <button type="button" class="btn btn-outline btn-icon" data-action="edit" data-id="${escapeHTML(tx.id)}" aria-label="Edit transaction" title="Edit">
                <i data-lucide="pencil" aria-hidden="true"></i>
              </button>
              <button type="button" class="btn btn-danger btn-icon" data-action="delete" data-id="${escapeHTML(tx.id)}" aria-label="Delete transaction" title="Delete">
                <i data-lucide="trash-2" aria-hidden="true"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  renderLucideIcons(tableBody);
}

function updateNetBalancePill(transactions) {
  const balanceEl = document.getElementById("ledgerNetBalance");

  if (!balanceEl) {
    return;
  }

  const totalIncome = transactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const totalExpense = transactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);

  const rawBalance = Number((totalIncome - totalExpense).toFixed(2));
  const netBalance = Math.max(0, rawBalance);

  balanceEl.textContent = formatEuro(netBalance);
  balanceEl.classList.remove("text-danger");
}

/* 5. Date Helper */

function setDefaultFormDate() {
  const dateInput = document.getElementById("txDate");

  if (!dateInput) {
    return;
  }

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  dateInput.value = `${year}-${month}-${day}`;
}
