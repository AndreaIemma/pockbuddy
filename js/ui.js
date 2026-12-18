/*
Shared UI & Navigation Controller
Handles route protection, Light/Dark theme toggle, mobile menu,
sign out, 4-second toast notifications, modal dialogs and formatting helpers.
*/

/* 1. Module State */

let toastTimeoutId = null;
let pendingConfirmAction = null;

applyTheme(getSavedTheme());
enforceRouteProtection();

document.addEventListener("DOMContentLoaded", () => {
  renderLucideIcons();
  initThemeToggle();
  initMobileMenu();
  initLogoutButton();
  initLegalDialog();
  initConfirmDialog();
});

/* 2. Route Protection & SVG Icons */

function enforceRouteProtection() {
  const body = document.body;

  if (!body) {
    return;
  }

  const isProtectedPage = body.getAttribute("data-protected") === "true";
  const activeUser = getCurrentUser();

  if (isProtectedPage && !activeUser) {
    window.location.href = "index.html";
  }
}

function renderLucideIcons(root) {
  if (!window.lucide) {
    return;
  }

  if (root) {
    window.lucide.createIcons({ root: root });
  } else {
    window.lucide.createIcons();
  }
}

/* 3. Light / Dark Theme Switch */

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function initThemeToggle() {
  const toggleBtn = document.getElementById("themeToggle");

  if (!toggleBtn) {
    return;
  }

  toggleBtn.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    let nextTheme = "light";

    if (currentTheme === "light") {
      nextTheme = "dark";
    }

    applyTheme(nextTheme);
    saveTheme(nextTheme);
  });
}

/* 4. Mobile Hamburger Navigation */

function initMobileMenu() {
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (!menuToggle || !navLinks) {
    return;
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");

    if (isOpen) {
      menuToggle.classList.add("is-open");
      menuToggle.setAttribute("aria-expanded", "true");
    } else {
      menuToggle.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });

  const links = navLinks.querySelectorAll("a");

  links.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("is-open");
      menuToggle.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* 5. Sign Out Handler */

function initLogoutButton() {
  const logoutBtn = document.getElementById("logoutBtn");

  if (!logoutBtn) {
    return;
  }

  logoutBtn.addEventListener("click", () => {
    clearCurrentUser();
    window.location.href = "index.html";
  });
}

/* 6. Fintech Toast Notifications */

function showToast(message, variant) {
  const toastEl = document.getElementById("toast");

  if (!toastEl) {
    return;
  }

  toastEl.textContent = message;
  toastEl.classList.remove("toast-success", "toast-error");

  if (variant === "success") {
    toastEl.classList.add("toast-success");
  } else if (variant === "error") {
    toastEl.classList.add("toast-error");
  }

  toastEl.classList.add("show");

  if (toastTimeoutId !== null) {
    clearTimeout(toastTimeoutId);
  }

  toastTimeoutId = setTimeout(() => {
    toastEl.classList.remove("show");
    toastTimeoutId = null;
  }, 5000);
}

/* 7. Native HTML5 Legal & Confirmation Modal Dialogs */

function isClickOutsideDialog(dialog, event) {
  const rect = dialog.getBoundingClientRect();
  const isOutsideX = event.clientX < rect.left || event.clientX > rect.right;
  const isOutsideY = event.clientY < rect.top || event.clientY > rect.bottom;

  return isOutsideX || isOutsideY;
}

function initLegalDialog() {
  const dialog = document.getElementById("legalDialog");
  const titleEl = document.getElementById("legalDialogTitle");
  const bodyEl = document.getElementById("legalDialogBody");
  const closeBtn = document.getElementById("closeLegalDialog");
  const legalTriggers = document.querySelectorAll("[data-legal]");

  if (!dialog || !titleEl || !bodyEl || !closeBtn) {
    return;
  }

  const legalTexts = {
    privacy: {
      title: "Privacy Policy",
      content:
        "PockBuddy operates with a privacy-first local architecture. All account details, budget settings and transaction records are stored exclusively inside your browser's localStorage and are never transmitted to external tracking servers.",
    },
    terms: {
      title: "Terms & Rights",
      content:
        "PockBuddy is a personal finance tracking and simulation web application intended for individuals aged 18 and older. Displayed ECB interest rates and live Coinbase market quotes are provided for informational purposes only and do not constitute financial advice.",
    },
  };

  legalTriggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-legal");
      const entry = legalTexts[key];

      if (!entry) {
        return;
      }

      titleEl.textContent = entry.title;
      bodyEl.textContent = entry.content;
      dialog.showModal();
    });
  });

  closeBtn.addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && isClickOutsideDialog(dialog, event)) {
      dialog.close();
    }
  });
}

function initConfirmDialog() {
  const dialog = document.getElementById("confirmDialog");
  const yesBtn = document.getElementById("confirmDialogYes");
  const noBtn = document.getElementById("confirmDialogNo");

  if (!dialog || !yesBtn || !noBtn) {
    return;
  }

  yesBtn.addEventListener("click", () => {
    const actionToRun = pendingConfirmAction;
    pendingConfirmAction = null;
    dialog.close();

    if (typeof actionToRun === "function") {
      actionToRun();
    }
  });

  noBtn.addEventListener("click", () => {
    pendingConfirmAction = null;
    dialog.close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && isClickOutsideDialog(dialog, event)) {
      pendingConfirmAction = null;
      dialog.close();
    }
  });

  dialog.addEventListener("cancel", () => {
    pendingConfirmAction = null;
  });
}

function openConfirmDialog(message, onConfirm) {
  const dialog = document.getElementById("confirmDialog");
  const messageEl = document.getElementById("confirmDialogMessage");

  if (!dialog || !messageEl) {
    return;
  }

  messageEl.textContent = message;
  pendingConfirmAction = onConfirm;
  dialog.showModal();
}

/* 8. Shared Formatting & Security Helpers */

function formatEuro(amount) {
  let safeNumber = Number(amount);

  if (Number.isNaN(safeNumber)) {
    safeNumber = 0;
  }

  const formatted = safeNumber.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `€ ${formatted}`;
}

function escapeHTML(text) {
  if (text === null || text === undefined) {
    return "";
  }

  return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
