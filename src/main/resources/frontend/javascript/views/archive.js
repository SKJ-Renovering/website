"use strict"

// Arkiv-viewet: besvarede forespørgsler, vist én side ad gangen. Kan kun læses.
// Hele arkivet hentes på én gang, og opdelingen i sider sker her i frontend.
// Kræver css/dashboard.css.

import { formatDate, formatDay, fullName, replyDays, replyDaysText } from "../utils/format.js";
import { dashboardShell, initDashboardRail, setInboxBadge } from "../components/dashboard-rail.js";

const PAGE_SIZES = [15, 25, 50];
const PAGE_SIZE_KEY = "skj.archive.pageSize";
// Svartid på så mange dage eller mere vises med fersken-farve
const SLOW_REPLY_DAYS = 5;

const CHEVRON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
const CHEVRON_LEFT = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>`;
const LOCK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;

// Henter hele arkivet, nyeste svar først
async function fetchArchive() {
    const response = await fetch("/api/employee/archived-requests");
    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }
    return response.json();
}

// Antal ulæste forespørgsler i indbakken, til tallet i skinnen
async function fetchUnreadCount() {
    const response = await fetch("/api/employee/requests");
    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }
    const requests = await response.json();
    return requests.filter(request => !request.isRead).length;
}

// Husker valgt antal rækker per side i browseren
function loadPageSize() {
    try {
        const saved = Number(localStorage.getItem(PAGE_SIZE_KEY));
        return PAGE_SIZES.includes(saved) ? saved : PAGE_SIZES[0];
    } catch {
        return PAGE_SIZES[0];
    }
}

function savePageSize(size) {
    try {
        localStorage.setItem(PAGE_SIZE_KEY, String(size));
    } catch {
        // Fx privat vindue: så huskes valget bare ikke
    }
}

function initials(name) {
    return name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("");
}

// Sidetal der skal vises, fx [0, 1, 2, 3, "gap", 9]. Første og sidste side vises altid.
function pageItems(current, total) {
    if (total <= 7) {
        return [...Array(total).keys()];
    }
    const pages = new Set([0, total - 1, current - 1, current, current + 1]);
    if (current <= 3) [1, 2, 3, 4].forEach(p => pages.add(p));
    if (current >= total - 4) [total - 5, total - 4, total - 3, total - 2].forEach(p => pages.add(p));

    const sorted = [...pages].filter(p => p >= 0 && p < total).sort((a, b) => a - b);
    const items = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
        items.push(p);
    });
    return items;
}

function employeeCell(employeeName) {
    const cell = document.createElement("td");
    if (!employeeName) {
        cell.textContent = "Ukendt";
        cell.className = "request-table__muted";
        return cell;
    }
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = initials(employeeName);
    cell.append(avatar, employeeName);
    return cell;
}

function replyTimeCell(archived) {
    const cell = document.createElement("td");
    const days = replyDays(archived.dateTimeReceived, archived.dateTimeReplied);
    const pill = document.createElement("span");
    pill.className = "reply-pill" + (days !== null && days >= SLOW_REPLY_DAYS ? " reply-pill--slow" : "");
    pill.textContent = replyDaysText(days);
    cell.appendChild(pill);
    return cell;
}

function textCell(value, className) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "N/A";
    if (className) cell.className = className;
    return cell;
}

// Bygger hele arkiv-viewet inde i det element routeren giver os
export async function renderArchive(app) {
    const sizeOptions = PAGE_SIZES.map(size => `<option value="${size}">${size}</option>`).join("");

    app.innerHTML = dashboardShell("archive", `
        <div class="archive-head">
            <div>
                <h1>Arkiv</h1>
                <p class="archive-head__sub">Besvarede forespørgsler. De kan kun læses.</p>
            </div>
            <p class="archive-head__total" hidden></p>
        </div>
        <p id="status">Indlæser...</p>
        <div class="archive-table-wrap" hidden>
            <table class="request-table request-table--archive">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Navn</th>
                        <th>E-mail</th>
                        <th>Modtaget</th>
                        <th>Besvaret</th>
                        <th>Svartid</th>
                        <th>Besvaret af</th>
                        <th><span class="sr-only">Åbn</span></th>
                    </tr>
                </thead>
                <tbody id="archive-table-body"></tbody>
            </table>
        </div>
        <nav class="pager" aria-label="Sider i arkivet" hidden>
            <div class="pager__info">
                <label for="archive-page-size">Vis pr. side</label>
                <select id="archive-page-size" class="pager__size">${sizeOptions}</select>
                <span class="pager__range" aria-live="polite"></span>
            </div>
            <div class="pager__pages"></div>
        </nav>

        <dialog class="request-dialog request-dialog--archive" aria-labelledby="archive-dialog-title">
            <div class="request-dialog__header">
                <div>
                    <h2 id="archive-dialog-title"></h2>
                    <div class="request-dialog__meta"></div>
                </div>
                <button type="button" class="request-dialog__close" aria-label="Luk">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
                </button>
            </div>
            <ol class="archive-timeline">
                <li><span class="archive-timeline__label">Modtaget</span><span data-field="received"></span></li>
                <li data-step="first-read"><span class="archive-timeline__label">Læst første gang</span><span data-field="first-read"></span></li>
                <li><span class="archive-timeline__label">Besvaret og arkiveret</span><span data-field="replied"></span></li>
            </ol>
            <dl class="request-dialog__details">
                <div><dt>E-mail</dt><dd><a data-field="email"></a></dd></div>
                <div><dt>Telefon</dt><dd data-field="phone"></dd></div>
                <div><dt>Svartid</dt><dd data-field="reply-time"></dd></div>
                <div><dt>Besvaret af</dt><dd data-field="employee"></dd></div>
            </dl>
            <section class="request-dialog__message" aria-labelledby="archive-dialog-message-title">
                <h3 id="archive-dialog-message-title">Besked fra kunden</h3>
                <p class="request-dialog__body"></p>
            </section>
            <div class="request-dialog__actions request-dialog__actions--archive">
                <span class="read-only-note">${LOCK}Arkiverede forespørgsler kan ikke redigeres.</span>
                <div class="request-dialog__buttons">
                    <button type="button" class="request-dialog__button request-dialog__button--secondary" data-action="copy">Kopiér e-mail</button>
                    <button type="button" class="request-dialog__button request-dialog__button--secondary" data-action="close">Luk</button>
                </div>
            </div>
        </dialog>
    `);

    initDashboardRail(app);
    fetchUnreadCount()
        .then(count => setInboxBadge(app, count))
        .catch(error => console.error(error));

    const status = app.querySelector("#status");
    const total = app.querySelector(".archive-head__total");
    const tableWrap = app.querySelector(".archive-table-wrap");
    const tableBody = app.querySelector("#archive-table-body");
    const pager = app.querySelector(".pager");
    const pageSizeSelect = app.querySelector("#archive-page-size");
    const range = app.querySelector(".pager__range");
    const pageButtons = app.querySelector(".pager__pages");
    const dialog = setUpArchiveDialog(app.querySelector(".request-dialog--archive"));

    // Hele arkivet (fyldes når det er hentet) og antal rækker per side
    let archive = [];
    let size = loadPageSize();
    pageSizeSelect.value = String(size);

    function showStatus(text) {
        status.textContent = text;
        status.hidden = false;
        tableWrap.hidden = true;
        pager.hidden = true;
        total.hidden = true;
    }

    function renderRows(archivedRequests) {
        tableBody.replaceChildren();
        for (const archived of archivedRequests) {
            const row = document.createElement("tr");
            row.tabIndex = 0;
            row.addEventListener("click", () => dialog.open(archived));
            row.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    dialog.open(archived);
                }
            });

            const chevron = document.createElement("td");
            chevron.className = "request-table__chevron";
            chevron.innerHTML = CHEVRON;

            row.append(
                textCell("#" + archived.archivedRequestId, "request-table__muted"),
                textCell(fullName(archived)),
                textCell(archived.customerEmail, "request-table__muted"),
                textCell(formatDay(archived.dateTimeReceived)),
                textCell(formatDay(archived.dateTimeReplied)),
                replyTimeCell(archived),
                employeeCell(archived.employeeName),
                chevron
            );
            tableBody.appendChild(row);
        }
    }

    function pagerButton(content, label, targetPage, {current = false, disabled = false} = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pager__button";
        button.innerHTML = content;
        button.setAttribute("aria-label", label);
        button.disabled = disabled;
        if (current) button.setAttribute("aria-current", "page");
        if (!disabled && !current) {
            button.addEventListener("click", () => showPage(targetPage, {focusPager: true}));
        }
        return button;
    }

    function renderPager(page, totalPages, from, to) {
        range.textContent = `${from}–${to} af ${archive.length}`;

        const buttons = [pagerButton(CHEVRON_LEFT, "Forrige side", page - 1, {disabled: page === 0})];
        for (const item of pageItems(page, totalPages)) {
            if (item === "gap") {
                const gap = document.createElement("span");
                gap.className = "pager__gap";
                gap.setAttribute("aria-hidden", "true");
                gap.textContent = "…";
                buttons.push(gap);
            } else {
                buttons.push(pagerButton(String(item + 1), "Side " + (item + 1), item, {current: item === page}));
            }
        }
        buttons.push(pagerButton(CHEVRON, "Næste side", page + 1, {disabled: page >= totalPages - 1}));
        pageButtons.replaceChildren(...buttons);
    }

    // Viser én side af arkivet. page starter ved 0.
    function showPage(page, {focusPager = false} = {}) {
        const totalPages = Math.ceil(archive.length / size);
        const safePage = Math.min(Math.max(page, 0), totalPages - 1);
        const start = safePage * size;
        const rows = archive.slice(start, start + size);

        renderRows(rows);
        renderPager(safePage, totalPages, start + 1, start + rows.length);

        if (focusPager) {
            pageButtons.querySelector('[aria-current="page"]')?.focus();
            app.querySelector(".dash-main").scrollIntoView({block: "start"});
        }
    }

    // Nyt antal per side: start forfra på side 1
    pageSizeSelect.addEventListener("change", () => {
        size = Number(pageSizeSelect.value);
        savePageSize(size);
        showPage(0);
    });

    // Hele arkivet hentes én gang. Siderne laves ud fra listen her i browseren.
    try {
        archive = await fetchArchive();
    } catch (error) {
        showStatus("Kan ikke hente arkivet. Prøv venligst igen.");
        console.error(error);
        return;
    }

    if (archive.length === 0) {
        showStatus("Arkivet er tomt. Forespørgsler havner her, når de er besvaret.");
        return;
    }

    total.textContent = `${archive.length} i alt`;
    status.hidden = true;
    total.hidden = false;
    tableWrap.hidden = false;
    pager.hidden = false;
    showPage(0);
}

// Pop-up der viser én arkiveret forespørgsel. Der er ingen knapper der ændrer noget.
function setUpArchiveDialog(dialog) {
    const title = dialog.querySelector("#archive-dialog-title");
    const meta = dialog.querySelector(".request-dialog__meta");
    const received = dialog.querySelector('[data-field="received"]');
    const firstRead = dialog.querySelector('[data-field="first-read"]');
    const firstReadStep = dialog.querySelector('[data-step="first-read"]');
    const replied = dialog.querySelector('[data-field="replied"]');
    const emailLink = dialog.querySelector('[data-field="email"]');
    const phone = dialog.querySelector('[data-field="phone"]');
    const replyTime = dialog.querySelector('[data-field="reply-time"]');
    const employee = dialog.querySelector('[data-field="employee"]');
    const body = dialog.querySelector(".request-dialog__body");
    const copyButton = dialog.querySelector('[data-action="copy"]');

    let current = null;
    let copyResetTimer = null;

    dialog.querySelector(".request-dialog__close").addEventListener("click", () => dialog.close());
    dialog.querySelector('[data-action="close"]').addEventListener("click", () => dialog.close());

    // Klik på den mørke baggrund uden for pop-uppen lukker den
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });

    copyButton.addEventListener("click", async () => {
        if (!current) return;
        clearTimeout(copyResetTimer);
        try {
            await navigator.clipboard.writeText(current.customerEmail);
            copyButton.textContent = "Kopieret";
        } catch (error) {
            copyButton.textContent = "Kunne ikke kopiere";
            console.error(error);
        }
        copyResetTimer = setTimeout(() => {
            copyButton.textContent = "Kopiér e-mail";
        }, 2000);
    });

    return {
        open(archived) {
            current = archived;
            clearTimeout(copyResetTimer);
            copyButton.textContent = "Kopiér e-mail";

            title.textContent = fullName(archived);
            meta.textContent = `Arkiv #${archived.archivedRequestId} · oprindeligt forespørgsel #${archived.oldRequestId}`;

            received.textContent = formatDate(archived.dateTimeReceived);
            replied.textContent = formatDate(archived.dateTimeReplied);

            // Ældre arkiverede forespørgsler kan mangle tidspunktet: så vises trinnet som tomt
            const hasFirstRead = Boolean(archived.dateTimeFirstRead);
            firstRead.textContent = hasFirstRead ? formatDate(archived.dateTimeFirstRead) : "Ikke registreret";
            firstReadStep.classList.toggle("archive-timeline__step--missing", !hasFirstRead);

            emailLink.textContent = archived.customerEmail;
            emailLink.href = "mailto:" + encodeURIComponent(archived.customerEmail);

            phone.replaceChildren();
            if (archived.customerPhoneNumber) {
                const phoneLink = document.createElement("a");
                phoneLink.textContent = archived.customerPhoneNumber;
                phoneLink.href = "tel:" + archived.customerPhoneNumber.replace(/\s/g, "");
                phone.appendChild(phoneLink);
            } else {
                phone.textContent = "Ikke oplyst";
            }

            replyTime.textContent = replyDaysText(replyDays(archived.dateTimeReceived, archived.dateTimeReplied));
            employee.textContent = archived.employeeName ?? "Ukendt";
            body.textContent = archived.requestBody;

            dialog.showModal();
        }
    };
}
