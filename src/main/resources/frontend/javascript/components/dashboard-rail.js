

"use strict";

// Ikon-skinnen i venstre side, som alle dashboard-sider deler.
// Kræver css/dashboard.css.
//
// Brug:
//   app.innerHTML = dashboardShell("archive", `<h1>...</h1>...`);
//   initDashboardRail(app);
//   setInboxBadge(app, 3);

import { navigateTo } from "../router.js";

const ICONS = {
    overview: `<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>`,
    inbox: `<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>`,
    archive: `<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>`,
    home: `<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>`
};

// Tilføj nye dashboard-sider her (og i router.js + RoutingController)
const PAGES = [
    {key: "overview", path: "/dashboard/oversigt", label: "Oversigt", icon: "overview"},
    {key: "inbox", path: "/dashboard", label: "Indbakke", icon: "inbox"},
    {key: "archive", path: "/dashboard/arkiv", label: "Arkiv", icon: "archive"}
];

function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function railLink({key, path, label, icon: iconName}, activeKey) {
    const current = key === activeKey ? ` aria-current="page"` : "";
    const badge = key === "inbox" ? `<span class="dash-rail__badge" hidden></span>` : "";
    return `<a class="dash-rail__item" href="${path}" data-key="${key}"${current}>${icon(iconName)}<span>${label}</span>${badge}</a>`;
}

// Bygger hele dashboard-layoutet: skinnen til venstre og sidens indhold til højre
export function dashboardShell(activeKey, contentHtml) {
    return `
    <div class="dash-shell">
        <nav class="dash-rail" aria-label="Dashboard">
            <span class="dash-rail__logo" aria-hidden="true">SKJ</span>
            ${PAGES.map(page => railLink(page, activeKey)).join("")}
            <span class="dash-rail__spacer"></span>
            <a class="dash-rail__item" href="/">${icon("home")}<span>Forside</span></a>
        </nav>
        <div class="dash-main">${contentHtml}</div>
    </div>`;
}

// Links skifter side uden at genindlæse (ctrl/cmd-klik åbner stadig i ny fane)
export function initDashboardRail(app) {
    app.querySelector(".dash-rail").addEventListener("click", (event) => {
        const link = event.target.closest("a[href]");
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        navigateTo(link.getAttribute("href"));
    });
}

// Viser antal ulæste forespørgsler på Indbakke. 0 skjuler tallet.
export function setInboxBadge(app, unreadCount) {
    const badge = app.querySelector(".dash-rail__badge");
    if (!badge) return;
    badge.hidden = unreadCount <= 0;
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    const link = badge.closest("a");
    link.setAttribute("aria-label", unreadCount > 0 ? `Indbakke, ${unreadCount} ulæste` : "Indbakke");
}
