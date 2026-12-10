// Ikon-skinnen i venstre side, som alle dashboard-sider deler.
// Kræver css/dashboard/shell.css.
//
// Brug:
//   app.innerHTML = dashboardShell("archive", `<h1>...</h1>...`);
//   setInboxBadge(app, 3);
//
// Linkene har data-link, så routeren skifter side uden at genindlæse.
// Ikonerne står i components/icons.js.

import { ICONS } from "./icons.js";

// Tilføj nye dashboard-sider her (og i router.js + RoutingController)
const PAGES = [
    {key: "overview", path: "/dashboard/oversigt", label: "Oversigt", icon: "overview"},
    {key: "inbox", path: "/dashboard", label: "Indbakke", icon: "inbox"},
    {key: "archive", path: "/dashboard/arkiv", label: "Arkiv", icon: "archive"}
];

function railLink({key, path, label, icon}, activeKey) {
    const current = key === activeKey ? ` aria-current="page"` : "";
    const badge = key === "inbox" ? `<span class="dash-rail__badge" hidden></span>` : "";
    return `<a class="dash-rail__item" href="${path}" data-link data-key="${key}"${current}>${ICONS[icon]()}<span>${label}</span>${badge}</a>`;
}

// Log ud. En almindelig POST til /logout (ikke fetch og ikke data-link), så Spring Security
// selv afslutter sessionen og sender videre til /login?logout (se SecurityConfig).
function logoutButton() {
    return `
            <form class="dash-rail__logout" method="post" action="/logout">
                <button type="submit" class="dash-rail__item">${ICONS.logout()}<span>Log ud</span></button>
            </form>`;
}

// Bygger hele dashboard-layoutet: skinnen til venstre og sidens indhold til højre
export function dashboardShell(activeKey, contentHtml) {
    return `
    <div class="dash-shell">
        <nav class="dash-rail" aria-label="Dashboard">
            <span class="dash-rail__logo" aria-hidden="true">SKJ</span>
            ${PAGES.map(page => railLink(page, activeKey)).join("")}
            <span class="dash-rail__spacer"></span>
            <a class="dash-rail__item" href="/" data-link>${ICONS.home()}<span>Forside</span></a>
            ${logoutButton()}
        </nav>
        <div class="dash-main">${contentHtml}</div>
    </div>`;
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
