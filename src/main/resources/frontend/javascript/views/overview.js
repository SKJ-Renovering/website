// Oversigt (/dashboard/oversigt): velkomst, statistik for hele firmaet og to lister over
// forespørgsler der venter på svar (ulæste og læste). Data kommer fra GET /api/employee/overview?days=7|14|31.
// Kræver css/dashboard/overview.css og css/components/bar-chart.css.

import { formatDate, fullName, waitText, durationText, escapeHtml } from "../utils/format.js";
import { fetchOverview } from "../utils/api.js";
import { statusMessage, statusMarkup } from "../utils/dom.js";
import { dashboardShell, setInboxBadge } from "../components/dashboard-rail.js";
import { ICONS } from "../components/icons.js";
import { barChartMarkup, renderBarChart } from "../components/bar-chart.js";

const PERIODS = [7, 14, 31];

// "Se alle i indbakken" linker til indbakken
const INBOX_PATH = "/dashboard";

// Hver række linker til indbakken med ?aaben=<id>, så pop-uppen med netop den forespørgsel åbner
function requestPath(requestId) {
    return `${INBOX_PATH}?aaben=${encodeURIComponent(requestId)}`;
}

// "Fredag 4. december"
function todayText() {
    const text = new Date().toLocaleDateString("da-DK", {weekday: "long", day: "numeric", month: "long"});
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function waitingText(count) {
    return count === 1 ? "1 forespørgsel" : `${count} forespørgsler`;
}

function listBox({id, title, modifier}) {
    return `
    <section class="overview-list overview-list--${modifier}" aria-labelledby="${id}-title">
        <div class="overview-list__header">
            <div>
                <h2 id="${id}-title">${title}</h2>
            </div>
            <span class="overview-list__count" data-count></span>
        </div>
        <div class="overview-list__rows" data-rows></div>
        <div class="overview-list__footer">
            <span class="overview-list__more" data-more></span>
            <a class="btn btn--small overview-list__link" href="${INBOX_PATH}" data-link>Se alle i indbakken ${ICONS.arrowLink()}</a>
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

            ${statusMarkup()}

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
                ${barChartMarkup()}
            </section>

            <div class="overview-lists" hidden>
                ${listBox({id: "overview-unread", title: "Ulæst", modifier: "unread"})}
                ${listBox({id: "overview-read", title: "Læst", modifier: "read"})}
            </div>
        </div>
    `);

    const root = app.querySelector(".overview");
    const stats = root.querySelector(".overview-stats");
    const lists = root.querySelector(".overview-lists");
    const status = statusMessage(root.querySelector("#status"), [stats, lists]);
    let currentDays = 7;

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
            status.showContent();
            setInboxBadge(app, data.unreadTotal);
        } catch (error) {
            status.show("Kan ikke hente oversigten. Prøv venligst igen.");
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

    renderBarChart(root, data);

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
        rows.innerHTML = `<div class="overview-list__empty" role="img" aria-label="Ingen forespørgsler">${ICONS.check()}</div>`;
        return;
    }
    rows.innerHTML = requests.map(request => `
        <a class="overview-row" href="${requestPath(request.requestId)}" data-link aria-label="${escapeHtml(fullName(request))}, har ventet ${waitText(request.dateTimeReceived)}">
            ${rowHtml(request)}
        </a>`).join("");
}
