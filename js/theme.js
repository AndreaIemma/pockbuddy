const initialTheme = localStorage.getItem("pockbuddy_theme");
document.documentElement.setAttribute("data-theme", initialTheme === "light" ? "light" : "dark");
