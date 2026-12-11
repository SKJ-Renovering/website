import { ICONS } from "./icons.js";

// Nye dashboard-sider skal også tilføjes i router.js og RoutingController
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

// En almindelig formular-POST, ikke fetch, så Spring Security selv afslutter sessionen og omdirigerer
function logoutButton() {
    return `
            <form class="dash-rail__logout" method="post" action="/logout">
                <button type="submit" class="dash-rail__item">${ICONS.logout()}<span>Log ud</span></button>
            </form>`;
}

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

export function setInboxBadge(app, unreadCount) {
    const badge = app.querySelector(".dash-rail__badge");
    if (!badge) return;
    badge.hidden = unreadCount <= 0;
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    const link = badge.closest("a");
    link.setAttribute("aria-label", unreadCount > 0 ? `Indbakke, ${unreadCount} ulæste` : "Indbakke");
}
