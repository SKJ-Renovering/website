"use strict";

// Oversigt (/dashboard/oversigt): velkomst, statistik for hele firmaet og to lister over
// forespørgsler der har ventet for længe. Data kommer fra GET /api/employee/overview?days=7|14|31.
// Kræver css/dashboard.css.

import { navigateTo } from "../router.js";
import { formatDate, fullName, waitText, durationText } from "../utils/format.js";
import { dashboardShell, initDashboardRail, setInboxBadge } from "../components/dashboard-rail.js";

const PERIODS = [7, 14, 31];

// Rækkerne linker til indbakken, hvor forespørgslen kan åbnes
const INBOX_PATH = "/dashboard";

const CHECK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const ARROW_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

async function fetchOverview(days) {
    const response = await fetch("/api/employee/overview?days=" + days);
    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }
    return response.json();
}

// Kundenavne kommer fra formularen, så de skal escapes før de sættes ind som HTML
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
}

// "Fredag 4. december"
function todayText() {
    const text = new Date().toLocaleDateString("da-DK", {weekday: "long", day: "numeric", month: "long"});
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function waitingText(count) {
    return count === 1 ? "1 forespørgsel" : `${count} forespørgsler`;
}

function listBox({id, title, subtitle, modifier}) {
    return `
    <section class="overview-list overview-list--${modifier}" aria-labelledby="${id}-title">
        <div class="overview-list__header">
            <div>
                <h2 id="${id}-title">${title}</h2>
                <p>${subtitle}</p>
            </div>
            <span class="overview-list__count" data-count></span>
        </div>
        <div class="overview-list__rows" data-rows></div>
        <div class="overview-list__footer">
            <span class="overview-list__more" data-more></span>
            <a class="overview-list__link" href="${INBOX_PATH}" data-nav>Se alle i indbakken ${ARROW_ICON}</a>
        </div>
    </section>`;
}

export async function renderOverview(app) {
    // TODO: Tilføj medarbejderens navn: "Velkommen, <fornavn>". Navnet skal komme fra den indloggede
    //  medarbejder, så det kan først laves når der er login (Spring Security).
    app.innerHTML = dashboardShell("overview", `
        <div class="overview">
            <header class="overview__header">
                <div>
                    <p class="overview__date">${todayText()}</p>
                    <h1>Velkommen</h1>
                </div>
                <p class="overview__waiting" data-waiting hidden></p>
            </header>

            <p id="status">Indlæser...</p>

            <section class="overview-stats" aria-labelledby="overview-stats-title" hidden>
                <div class="overview-stats__top">
                    <h2 id="overview-stats-title">Overblik</h2>
                    <div class="overview-period" role="group" aria-label="Periode">
                        ${PERIODS.map(days => `<button type="button" data-days="${days}" aria-pressed="${days === 7}">${days} dage</button>`).join("")}
                    </div>
                </div>
                <div class="overview-stats__tiles">
                    <div class="overview-tile"><p>Modtaget</p><p class="overview-tile__value" data-stat="received"></p></div>
                    <div class="overview-tile"><p>Sendt</p><p class="overview-tile__value" data-stat="replied"></p></div>
                    <div class="overview-tile"><p>Gns. svartid</p><p class="overview-tile__value" data-stat="average"></p></div>
                </div>
                <div class="overview-chart-area">
                    <div class="overview-chart__axis" aria-hidden="true" data-axis></div>
                    <div class="overview-chart" role="img" data-chart></div>
                    <div class="overview-chart__labels" aria-hidden="true" data-labels></div>
                </div>
                <div class="overview-chart__legend">
                    <span><span class="overview-chart__key overview-chart__key--received"></span>Modtaget</span>
                    <span><span class="overview-chart__key overview-chart__key--replied"></span>Sendt</span>
                </div>
            </section>

            <div class="overview-lists" hidden>
                ${listBox({id: "overview-unread", title: "Ulæst", subtitle: "Over 48 timer", modifier: "unread"})}
                ${listBox({id: "overview-read", title: "Læst", subtitle: "Over 72 timer", modifier: "read"})}
            </div>
        </div>
    `);

    initDashboardRail(app);

    const root = app.querySelector(".overview");
    const status = root.querySelector("#status");
    const stats = root.querySelector(".overview-stats");
    const lists = root.querySelector(".overview-lists");
    let currentDays = 7;

    // Links i lister skifter side uden at genindlæse (ctrl/cmd-klik åbner stadig i ny fane)
    root.addEventListener("click", (event) => {
        const link = event.target.closest("a[data-nav]");
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        navigateTo(link.getAttribute("href"));
    });

    root.querySelector(".overview-period").addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-days]");
        if (!button) return;
        const days = Number(button.dataset.days);
        if (days === currentDays) return;
        currentDays = days;
        root.querySelectorAll(".overview-period button").forEach(b => {
            b.setAttribute("aria-pressed", String(Number(b.dataset.days) === days));
        });
        await load();
    });

    async function load() {
        try {
            const data = await fetchOverview(currentDays);
            // Brugeren kan have skiftet periode igen, mens vi ventede
            if (data.days !== currentDays) return;
            renderAll(root, data);
            status.hidden = true;
            stats.hidden = false;
            lists.hidden = false;
            setInboxBadge(app, data.unreadTotal);
        } catch (error) {
            status.textContent = "Kan ikke hente oversigten. Prøv venligst igen.";
            status.hidden = false;
            console.error(error);
        }
    }

    await load();
}

function renderAll(root, data) {
    const waiting = root.querySelector("[data-waiting]");
    waiting.innerHTML = `Du har <strong>${waitingText(data.waitingCount)}</strong> der venter på dig`;
    waiting.hidden = false;

    root.querySelector('[data-stat="received"]').textContent = data.received;
    root.querySelector('[data-stat="replied"]').textContent = data.replied;
    root.querySelector('[data-stat="average"]').textContent = durationText(data.averageReplyMinutes);

    renderChart(root, data);

    const now = new Date();
    renderList(root.querySelector(".overview-list--unread"), data.unread, data.unreadCount, request => `
        <span class="overview-row__dot" aria-hidden="true"></span>
        <span class="overview-row__text">
            <strong>${escapeHtml(fullName(request))}</strong>
            <span>Modtaget ${formatDate(request.dateTimeReceived)}</span>
        </span>
        <span class="overview-row__wait">${waitText(request.dateTimeReceived, now)}</span>`);

    renderList(root.querySelector(".overview-list--read"), data.read, data.readCount, request => `
        <span class="overview-row__text">
            <strong>${escapeHtml(fullName(request))}</strong>
            <span>Modtaget ${formatDate(request.dateTimeReceived)} · læst af ${escapeHtml(request.readByEmployeeName ?? "ukendt")}</span>
        </span>
        <span class="overview-row__wait">${waitText(request.dateTimeReceived, now)}</span>`);
}

// Højst 4 rækker (begrænses i backend). Tom liste viser et flueben.
function renderList(box, requests, total, rowHtml) {
    box.querySelector("[data-count]").textContent = total;
    box.querySelector("[data-more]").textContent = total > requests.length ? `+${total - requests.length} flere` : "";

    const rows = box.querySelector("[data-rows]");
    if (requests.length === 0) {
        rows.innerHTML = `<div class="overview-list__empty" role="img" aria-label="Ingen forespørgsler">${CHECK_ICON}</div>`;
        return;
    }
    rows.innerHTML = requests.map(request => `
        <a class="overview-row" href="${INBOX_PATH}" data-nav aria-label="${escapeHtml(fullName(request))}, har ventet ${waitText(request.dateTimeReceived)}">
            ${rowHtml(request)}
        </a>`).join("");
}

// Ugedag for 7 dage, ellers dato. Ved 14/31 dage vises kun hver 2./5. etiket, talt fra i dag.
function dayLabel(dateString, index, count) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (count <= 7) {
        return date.toLocaleDateString("da-DK", {weekday: "short"}).replace(".", "");
    }
    const every = count <= 14 ? 2 : 5;
    return (count - 1 - index) % every === 0 ? `${day}/${month}` : "";
}

// Afstanden mellem linjerne bag søjlerne. Én linje pr. forespørgsel, indtil der bliver for mange linjer.
function gridStep(max) {
    if (max <= 10) return 1;
    if (max <= 20) return 2;
    if (max <= 50) return 5;
    return 10 * Math.ceil(max / 100);
}

function renderChart(root, data) {
    const chart = root.querySelector("[data-chart]");
    const axis = root.querySelector("[data-axis]");
    const labels = root.querySelector("[data-labels]");
    const days = data.perDay;
    const max = Math.max(1, ...days.map(d => Math.max(d.received, d.replied)));
    const step = gridStep(max);
    const top = Math.ceil(max / step) * step;   // y-aksens øverste værdi
    const lines = top / step;

    chart.style.setProperty("--overview-days", days.length);
    chart.style.setProperty("--overview-lines", lines);
    labels.style.setProperty("--overview-days", days.length);
    chart.classList.toggle("overview-chart--dense", days.length > 14);
    chart.setAttribute("aria-label",
        `Søjlediagram over de sidste ${data.days} dage: ${data.received} modtaget og ${data.replied} sendt i alt.`);

    // Tal på y-aksen ud for hver linje
    axis.innerHTML = Array.from({length: lines + 1}, (_, i) => i * step)
        .map(value => `<span style="bottom: ${(value / top) * 100}%">${value}</span>`).join("");

    chart.innerHTML = days.map(d => `
        <div class="overview-chart__day" title="${d.date}: ${d.received} modtaget, ${d.replied} sendt">
            <span class="overview-chart__bar overview-chart__bar--received" style="height: ${(d.received / top) * 100}%"></span>
            <span class="overview-chart__bar overview-chart__bar--replied" style="height: ${(d.replied / top) * 100}%"></span>
        </div>`).join("");

    labels.innerHTML = days.map((d, i) => `<span>${dayLabel(d.date, i, days.length)}</span>`).join("");
}
