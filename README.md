# PockBuddy — Personal Finance & Crypto Tracker

## Overview

**PockBuddy** is a multi-page personal finance web application built with **HTML5, CSS3, and Vanilla JavaScript**, designed around a clean Fintech aesthetic (_Obsidian, Bronze Gold & Platinum_) with full **Dark / Light Mode** support.

The goal of the project was to build a realistic, self-contained financial dashboard without relying on frontend frameworks or a backend server. Users can register an 18+ account (or explore the app immediately through a 1-click Demo Account), record and filter income and expenses, track monthly budget limits and savings goals, monitor real-time fiat and cryptocurrency exchange rates, and inspect interactive financial charts — all with privacy-first local persistence in the browser.

## Live Demo

🚀 **[Explore PockBuddy Live](https://andreaiemma.github.io/pockbuddy/)**

> **Tip for testing:** Click **"Explore Demo Account"** on the login page to enter immediately with preloaded current-month transactions, a sample budget, and demo crypto holdings. Navigating across pages keeps your live edits visible; pressing **Refresh (`F5`)** automatically restores the original demo dataset without ever affecting registered user accounts.

## Screenshots

|               Authentication & 18+ Gateway                |                Financial Dashboard (Dark Mode)                |
| :-------------------------------------------------------: | :-----------------------------------------------------------: |
| ![Authentication Page](assets/screenshots/auth-login.png) | ![Dashboard Dark Mode](assets/screenshots/dashboard-dark.png) |

|                 Interactive Charts & Light Mode                 |                  Transactions CRUD Ledger                   |
| :-------------------------------------------------------------: | :---------------------------------------------------------: |
| ![Dashboard Light Mode](assets/screenshots/dashboard-light.png) | ![Transactions Ledger](assets/screenshots/transactions.png) |

|            Live Currency & Crypto Converter             |               Profile, Goals & Support               |
| :-----------------------------------------------------: | :--------------------------------------------------: |
| ![Currency Converter](assets/screenshots/converter.png) | ![Profile and Goals](assets/screenshots/profile.png) |

|                 Responsive Mobile Experience                  |
| :-----------------------------------------------------------: |
| ![Mobile Responsive View](assets/screenshots/mobile-view.png) |

## Features

### Authentication & Access Control (`index.html`)

- **Sign In & 18+ Account Registration:** Validates display name, email syntax, exact legal age (`18+`) in local timezone, and duplicate accounts.
- **Real-Time Strong Password Check:** Gives immediate feedback on every keystroke for minimum length (8 characters), uppercase, lowercase, number, and special symbol.
- **Dynamic Password Visibility Toggle:** Injects an accessible show/hide eye icon directly through the DOM.
- **1-Click Demo Explorer Account:** Launches a pre-populated demo session with current-month transactions and sample crypto holdings.
- **Route Protection:** Automatically blocks direct URL access to internal pages when no active session exists.

### Financial Dashboard & Interactive Charts (`dashboard.html`)

- **Animated KPI Cards:** Displays _Total Balance_, _Total Income_, _Total Expenses_, and _Daily Interest_ with smooth 60fps `requestAnimationFrame` count-up animations.
- **Parallel Live API Feeds:** Uses `Promise.all()` to fetch the ECB reference date (Frankfurter v2 API) and live EUR crypto quotes (Coinbase Public API v2) simultaneously.
- **4-View Theme-Aware Chart.js Canvas:**
  - **Monthly:** Comparative inflows vs. outflows bar chart with vertical canvas gradients.
  - **Categories:** Combined income and expense breakdown sorted by volume, filterable via legend clicks.
  - **Portfolio:** Doughnut chart merging EUR cash balance with live BTC, ETH, and SOL valuations synced from the Profile page.
  - **Net Balance:** Area line chart with custom Pointer Events scrubbing (click/touch and drag), a custom vertical crosshair plugin, and live date/movement inspection.
- **Recent Activity:** Lists the 5 most recent movements sorted chronologically.

### Transactions CRUD Ledger (`transactions.html`)

- **Full CRUD Operations:** Create, Read, Update, and Delete transactions persisted per user in `localStorage`.
- **Banking Balance Guard:** Prevents recording an expense that exceeds available funds and keeps rounding accurate to 2 decimal places.
- **Custom HTML5 Confirmation Modal:** Uses a styled `<dialog>` (_Yes / No_) instead of browser `confirm()` popups.
- **Live Search, Multi-Filter & Sorting:** Filter simultaneously by keyword, type (`income` / `expense`), and category, and sort by date or amount.

### Live Currency & Crypto Converter (`converter.html`)

- **Real-Time Exchange Rates:** Supports 5 fiat currencies (`EUR`, `USD`, `GBP`, `CHF`, `JPY`) and 3 cryptocurrencies (`BTC`, `ETH`, `SOL`) via Coinbase Public API v2.
- **Instant Recalculation & Swap:** Updates conversions on every keystroke without extra network calls and swaps base/target currencies in one click.
- **Smart Precision Formatting:** Displays up to 8 decimals (satoshi precision) for small crypto amounts and 4 decimals for low-unit fiat rates.
- **3-Tier Offline Fallback:** Automatically caches fetched rates in `localStorage` and switches cleanly to _Offline Cache_ mode if the network drops.

### Profile, Financial Goals & Support (`profile.html`)

- **Read-Only Verified Identity:** Displays dynamic user initials (or `PB` in Demo), account status badge, and locked identity fields (`readonly`), mirroring real banking UX.
- **Editable Financial Targets & Crypto Holdings:** Customizes monthly spending budget, savings target goal, and BTC/ETH/SOL holdings (starting cleanly at `0` for newly registered users) synced live with the Dashboard portfolio chart.
- **Live Progress Tracking:** Accessible progress bars (`aria-valuenow`) with semantic thresholds (Green `< 75%`, Amber `>= 75%`, Red `>= 100%`), a 2x2 financial metrics grid (_Remaining Monthly Budget_, _Current Net Balance_, _Monthly Income_, _Monthly Savings Rate_), and a dynamic budget status banner.
- **Persistent Support Desk:** Validates and saves _Contact Us_ support tickets directly into `localStorage`.

### Shared UI, Accessibility & Responsiveness

- **Zero-Flash Dark / Light Theme:** Applies the saved theme before first paint via a synchronous `<head>` script (`theme.js`) and dynamically re-renders active charts on toggle.
- **Non-Intrusive Snackbar Notifications:** Bottom-aligned Bronze Gold toast messages with a 5-second auto-dismiss timer and `sessionStorage` guard so the welcome greeting only appears once per login.
- **Responsive Design:** Adapts cleanly from desktop monitors down to extra-narrow smartphones (`<= 400px`) with a pure CSS animated hamburger menu.

## Technologies

- **HTML5:** Semantic structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), native `<dialog>` modals, and ARIA attributes (`role="status"`, `aria-live`, `aria-expanded`, `aria-valuenow`).
- **CSS3:** Custom Properties (`:root` design tokens), CSS Grid & Flexbox, `overflow-x: clip`, responsive `@media` queries, and pure CSS micro-interactions.
- **Vanilla JavaScript (ES6+):** Modular multi-file architecture with `async`/`await`, `fetch()`, `Promise.all()`, `localStorage` / `sessionStorage`, Pointer Events, Canvas 2D API, and Event Delegation.
- **External APIs:**
  - [Coinbase Public Exchange Rates API v2](https://api.coinbase.com/v2/exchange-rates?currency=EUR) — live fiat and crypto rates.
  - [Frankfurter API v2 (ECB Provider)](https://api.frankfurter.dev/v2/rate/eur/usd?providers=ecb) — live ECB reference feed date.
- **Bundled Local Libraries (Zero CDN Dependency):**
  - [Chart.js](https://www.chartjs.org/) (`js/vendor/chart.umd.min.js`) — interactive canvas charts.
  - [Lucide Icons](https://lucide.dev/) (`js/vendor/lucide.min.js`) — crisp vector SVG icons.

## Project Structure

```text
pockbuddy/
├── index.html                  # Authentication gateway (Sign In, 18+ Sign Up, Demo)
├── dashboard.html              # KPI overview, 4-view charts & recent movements
├── transactions.html           # Full CRUD ledger with search, filters & sorting
├── converter.html              # Live fiat/crypto converter & reference rates board
├── profile.html                # Identity, budget/savings goals, crypto holdings & support
├── css/
│   ├── style.css               # Design tokens, Dark/Light themes, navbar, toast, footer
│   └── pages.css               # Page-specific layouts (Transactions, Converter, Profile)
├── js/
│   ├── theme.js                # Synchronous anti-flash theme loader (<head>)
│   ├── storage.js              # Centralized localStorage manager & Demo reload reset
│   ├── ui.js                   # Route protection, theme switch, modals, toast & helpers
│   ├── auth.js                 # Login, 18+ age check, strong password & Demo login
│   ├── dashboard.js            # KPI count-up, parallel API fetches & 4-view Chart.js
│   ├── transactions.js         # CRUD logic, Event Delegation & available balance guard
│   ├── converter.js            # Coinbase API fetch, offline cache & precision formatting
│   ├── profile.js              # Financial progress bars, crypto sync & support tickets
│   └── vendor/
│       ├── chart.umd.min.js    # Bundled Chart.js library
│       └── lucide.min.js       # Bundled Lucide SVG icon library
├── assets/
│   └── screenshots/            # Application screenshots for documentation
└── README.md
```

## Usage

1. **Explore instantly with the Demo Account:**
   - Open the app and click **"Explore Demo Account"**.
   - Test adding or deleting transactions, adjusting monthly budget limits or crypto holdings on **Profile**, and switching across all 4 chart views on **Dashboard**.
   - Press **`F5` (Refresh)** at any time to restore the original demo profile and transactions.
2. **Create a personal 18+ account:**
   - Click **"Create one"** on `index.html`, enter a valid email, a date of birth confirming age `18+`, and a strong password.
   - New accounts start completely clean (`€ 0.00` balance, `0` budget/goals/crypto, empty converter input).
   - Start by recording an income on **Transactions**, then set your budget, savings target, and crypto holdings on **Profile**.
3. **Test offline resilience:**
   - Open **Converter** while online so rates are cached, switch your browser DevTools Network tab to **Offline**, and click **"Refresh Live Rates"** to see the _Offline Cache_ fallback in action.

## Technical Decisions

- **Layered Script Architecture (`defer`):** Instead of duplicating logic across 5 HTML pages, `storage.js` acts as the single data access layer and `ui.js` manages shared navigation, security, modals, and formatting helpers. Each page then loads only its dedicated controller script.
- **Per-Account Data Isolation:** Transactions are stored under `pockbuddy_transactions_<user_email>` instead of a single shared key. This ensures the Demo Account and registered accounts never mix data.
- **Synchronous Anti-Flash Theme (`theme.js`):** Loading a tiny 2-line script synchronously in `<head>` prevents Dark/Light theme flickering before CSS is rendered.
- **Zero-Dependency Local Vendors:** Bundling `chart.umd.min.js` and `lucide.min.js` inside `js/vendor/` guarantees consistent icons and charts even without an internet connection.
- **Security & Input Sanitization:** All user-generated text rendered inside dynamic HTML templates passes through `escapeHTML()`, while status messages and toast notifications exclusively use `textContent` to prevent XSS injection.
- **Transparent ECB Reference Feed:** Because official ECB XML endpoints restrict browser CORS requests, the dashboard queries Frankfurter v2 (`providers=ecb`) to verify live ECB feed availability and applies a `2.50%` reference annual rate for the daily interest simulation.

## Challenges and Solutions

1. **Sticky Navbar Broken by `overflow-x: hidden`:**
   - _Problem:_ Preventing horizontal scroll on mobile with `overflow-x: hidden` on `html`/`body` inadvertently created a scroll container that disabled `position: sticky` on `.navbar`.
   - _Solution:_ Switched to `overflow-x: clip`, which blocks horizontal overflow without breaking sticky positioning.
2. **Chart.js Colors Out of Sync with Theme Toggle:**
   - _Problem:_ Canvas elements do not automatically react to CSS variable changes when switching between Dark and Light Mode.
   - _Solution:_ Added `getChartThemeColors()` using `getComputedStyle(document.documentElement)` and synced the `#themeToggle` listener via `requestAnimationFrame()` to cleanly destroy and re-render the active chart.
3. **JavaScript Floating-Point Precision & Falsy `0` Traps:**
   - _Problem:_ Subtracting decimals in IEEE 754 could trigger false "insufficient balance" errors, and using `Number(val) || 1500` overwrote intentional `0` values on new user profiles.
   - _Solution:_ Rounded monetary comparisons with `Number(...toFixed(2))`, added explicit `!Number.isNaN(val) && val >= 0` checks, and added zero-division guards before computing progress bar percentages.
4. **Timezone Bug in 18+ Age Calculation:**
   - _Problem:_ Parsing `"YYYY-MM-DD"` directly with `new Date(str)` interprets the date as UTC midnight, which can shift the day backward depending on timezone.
   - _Solution:_ Split the date string manually and constructed `new Date(year, month - 1, day)` in local time.
5. **Cross-Device Chart Scrubbing on Net Balance:**
   - _Problem:_ Passive hover tooltips felt imprecise on touchscreens and clashed with dragging.
   - _Solution:_ Disabled passive Chart.js events on the Net Balance view and implemented unified **Pointer Events** (`onpointerdown`, `onpointermove`, `onpointerup`) with `setPointerCapture()`, paired with a custom vertical crosshair canvas plugin.

## What I Learned

- Designing a maintainable multi-page Vanilla JavaScript architecture with clear separation of concerns (data layer, shared UI layer, and page controllers).
- Working confidently with modern JavaScript array methods (`.filter()`, `.map()`, `.reduce()`, `.find()`, `.some()`, `.sort()`) while keeping data immutable.
- Handling asynchronous API requests with `async`/`await`, `fetch()`, `Promise.all()`, HTTP status checks (`response.ok`), and resilient offline fallbacks.
- Mastering DOM manipulation, **Event Delegation** (`.closest()`), native HTML5 `<dialog>` modals, and differentiating `localStorage` vs. `sessionStorage`.
- Bridging CSS and JavaScript cleanly through CSS custom properties, responsive breakpoints, accessibility attributes, and interactive `<canvas>` graphics.
- Debugging real-world edge cases methodically using Chrome DevTools (_Elements_, _Console_, _Network_, _Application_, and _Sources_).

## Future Improvements

- **Backend & REST API:** Build a dedicated server with **Node.js + Express** (or **NestJS**) to move business logic and validation server-side.
- **Relational Database:** Migrate from `localStorage` to **PostgreSQL** (with Prisma or Drizzle ORM) for multi-device synchronization and reliable transaction history.
- **Production Authentication:** Implement secure password hashing (**bcrypt / Argon2**), **JWT** or HTTP-only session cookies, and email verification.
- **Modern Frontend Framework:** Evolve the interface into a component-based Single Page Application using **React** and **TypeScript** for strict type safety and reusable state management.
- **Extended Financial Tools:** Add multi-currency accounts, recurring scheduled transactions, PDF/CSV bank statement exports, and historical crypto price charts.

---

_Designed and developed by **Andrea Iemma**. Financial rates and daily interest figures are provided for educational and simulation purposes only and do not constitute financial advice._
