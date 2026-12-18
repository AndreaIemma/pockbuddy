/*
Authentication Gateway Controller
Handles Sign In, 18+ Registration with Date validation, real-time strong password checks,
1-click Demo Account access and dynamic password visibility toggles.
*/

/* 1. Active Session Redirect */

document.addEventListener("DOMContentLoaded", () => {
  const existingSession = getCurrentUser();

  if (existingSession) {
    window.location.href = "dashboard.html";
    return;
  }

  initPasswordVisibilityToggles();
  initAuthViewSwitch();
  initLoginForm();
  initRegisterForm();
  initDemoAccountButton();
});

/* 2. Dynamic Password Visibility Toggle (Eye Icon) */

function initPasswordVisibilityToggles() {
  const passwordInputs = document.querySelectorAll('input[type="password"]');

  passwordInputs.forEach((input) => {
    const wrapper = document.createElement("div");
    wrapper.style.position = "relative";
    wrapper.style.display = "flex";
    wrapper.style.alignItems = "center";

    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);
    input.style.paddingRight = "2.6rem";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.setAttribute("aria-label", "Show or hide password");
    toggleBtn.title = "Show / Hide password";

    toggleBtn.style.position = "absolute";
    toggleBtn.style.right = "0.75rem";
    toggleBtn.style.background = "none";
    toggleBtn.style.border = "none";
    toggleBtn.style.padding = "0";
    toggleBtn.style.cursor = "pointer";
    toggleBtn.style.color = "var(--text-muted)";
    toggleBtn.style.display = "inline-flex";
    toggleBtn.style.alignItems = "center";

    toggleBtn.innerHTML = '<i data-lucide="eye" aria-hidden="true"></i>';
    wrapper.appendChild(toggleBtn);

    toggleBtn.addEventListener("click", () => {
      if (input.type === "password") {
        input.type = "text";
        toggleBtn.innerHTML = '<i data-lucide="eye-off" aria-hidden="true"></i>';
        toggleBtn.style.color = "var(--accent-primary)";
      } else {
        input.type = "password";
        toggleBtn.innerHTML = '<i data-lucide="eye" aria-hidden="true"></i>';
        toggleBtn.style.color = "var(--text-muted)";
      }

      renderLucideIcons(toggleBtn);
    });
  });

  renderLucideIcons();
}

/* 3. Sign In / Create Account View Switcher */

function initAuthViewSwitch() {
  const loginSection = document.getElementById("loginView");
  const registerSection = document.getElementById("registerView");
  const showRegisterBtn = document.getElementById("showRegisterBtn");
  const showLoginBtn = document.getElementById("showLoginBtn");
  const loginError = document.getElementById("loginError");
  const registerError = document.getElementById("registerError");

  if (!loginSection || !registerSection || !showRegisterBtn || !showLoginBtn) {
    return;
  }

  showRegisterBtn.addEventListener("click", () => {
    loginSection.classList.add("hidden");
    registerSection.classList.remove("hidden");

    if (loginError) {
      loginError.textContent = "";
    }
  });

  showLoginBtn.addEventListener("click", () => {
    registerSection.classList.add("hidden");
    loginSection.classList.remove("hidden");

    if (registerError) {
      registerError.textContent = "";
    }
  });
}

/* 4. Sign In Form Validation & Login */

function initLoginForm() {
  const loginForm = document.getElementById("loginForm");
  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const errorEl = document.getElementById("loginError");

  if (!loginForm || !emailInput || !passwordInput || !errorEl) {
    return;
  }

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.textContent = "";

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!email || !password) {
      errorEl.textContent = "Please enter both your email address and password.";
      return;
    }

    const users = getUsers();
    const matchedUser = users.find((user) => user.email === email);

    if (!matchedUser || matchedUser.password !== password) {
      errorEl.textContent = "Invalid email or password. Please try again or create an account.";
      return;
    }

    setCurrentUser(matchedUser);
    showToast(`Welcome back, ${matchedUser.name}!`, "success");

    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 600);
  });
}

/* 5. 18+ Registration Form, Strong Password & Age Validation */

function initRegisterForm() {
  const registerForm = document.getElementById("registerForm");
  const nameInput = document.getElementById("registerName");
  const emailInput = document.getElementById("registerEmail");
  const dobInput = document.getElementById("registerDob");
  const passwordInput = document.getElementById("registerPassword");
  const errorEl = document.getElementById("registerError");

  if (!registerForm || !nameInput || !emailInput || !dobInput || !passwordInput || !errorEl) {
    return;
  }

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  dobInput.max = `${year}-${month}-${day}`;

  passwordInput.addEventListener("input", () => {
    const currentPassword = passwordInput.value;

    if (currentPassword === "") {
      errorEl.textContent = "";
      return;
    }

    errorEl.textContent = validateStrongPassword(currentPassword);
  });

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.textContent = "";

    const fullName = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const dobValue = dobInput.value;
    const password = passwordInput.value;

    if (fullName.length < 2) {
      errorEl.textContent = "Please enter your full name (at least 2 characters).";
      return;
    }

    if (!isValidEmail(email)) {
      errorEl.textContent = "Please enter a valid email address.";
      return;
    }

    if (!dobValue) {
      errorEl.textContent = "Please select your date of birth.";
      return;
    }

    const age = calculateExactAge(dobValue);

    if (Number.isNaN(age) || age < 18) {
      errorEl.textContent = "You must be at least 18 years old to open a PockBuddy account.";
      return;
    }

    const passwordError = validateStrongPassword(password);

    if (passwordError !== "") {
      errorEl.textContent = passwordError;
      return;
    }

    const users = getUsers();
    const alreadyExists = users.some((user) => user.email === email);

    if (alreadyExists) {
      errorEl.textContent = "An account with this email already exists. Please Sign In.";
      return;
    }

    const newUser = {
      name: fullName,
      email: email,
      dob: dobValue,
      password: password,
      monthlyBudget: 1500,
      savingsGoal: 10000,
      cryptoHoldings: {
        BTC: 0,
        ETH: 0,
        SOL: 0,
      },
      isDemo: false,
    };

    users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);

    showToast(`Account created! Welcome, ${newUser.name}.`, "success");

    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 600);
  });
}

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

function validateStrongPassword(password) {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }

  let hasUppercase = false;
  let hasLowercase = false;
  let hasNumber = false;
  let hasSymbol = false;
  const allowedSymbols = "!@#$%^&*()_+-=[]{};:,.<>/?";

  for (let i = 0; i < password.length; i++) {
    const char = password[i];

    if (char >= "A" && char <= "Z") {
      hasUppercase = true;
    } else if (char >= "a" && char <= "z") {
      hasLowercase = true;
    } else if (char >= "0" && char <= "9") {
      hasNumber = true;
    } else if (allowedSymbols.includes(char)) {
      hasSymbol = true;
    }
  }

  if (!hasUppercase) {
    return "Password must include at least one uppercase letter (A-Z).";
  }

  if (!hasLowercase) {
    return "Password must include at least one lowercase letter (a-z).";
  }

  if (!hasNumber) {
    return "Password must include at least one number (0-9).";
  }

  if (!hasSymbol) {
    return "Password must include at least one symbol (e.g. ! @ # $ % &).";
  }

  return "";
}

function calculateExactAge(birthDateString) {
  const parts = birthDateString.split("-");

  if (parts.length !== 3) {
    return NaN;
  }

  const birthYear = Number(parts[0]);
  const birthMonth = Number(parts[1]) - 1;
  const birthDay = Number(parts[2]);

  const today = new Date();
  const birthDate = new Date(birthYear, birthMonth, birthDay);

  if (Number.isNaN(birthDate.getTime())) {
    return NaN;
  }

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age = age - 1;
  }

  return age;
}

/* 6. One-Click Demo Account Access */

function initDemoAccountButton() {
  const demoBtn = document.getElementById("demoLoginBtn");

  if (!demoBtn) {
    return;
  }

  demoBtn.addEventListener("click", () => {
    const demoUser = {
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

    setCurrentUser(demoUser);
    resetDemoTransactions();
    window.location.href = "dashboard.html";
  });
}
