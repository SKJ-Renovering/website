// Arkiv-viewet: besvarede forespørgsler, vist én side ad gangen. Kan kun læses.
// Hele arkivet hentes på én gang, og opdelingen i sider sker her i frontend (components/pager.js).
// Kræver css/dashboard/ (table, request-dialog, archive) og css/components/pager.css.

import { formatDate, formatDay, fullName, replyDays, replyDaysText } from "../utils/format.js";
import { fetchArchive, fetchUnreadCount, saveArchivedNote } from "../utils/api.js";
import { setupDialogClose, makeRowActivatable, textCell, statusMessage, statusMarkup } from "../utils/dom.js";
import { dashboardShell, setInboxBadge } from "../components/dashboard-rail.js";
import { ICONS } from "../components/icons.js";
import { pagerMarkup, createPager } from "../components/pager.js";
import { dialogHeaderMarkup, renderEmail, renderPhone, renderFirstRead } from "../components/request-details.js";
import { looksLikeHtml, sanitizeRichText } from "../utils/rich-text.js";
import { filterAndSort, setUpSearch, setUpSortButtons } from "../utils/table-controls.js";
import { noteToggleMarkup, noteCardMarkup, setUpNotePanel } from "../components/note-panel.js";

const PAGE_SIZES = [15, 25, 50];
const PAGE_SIZE_KEY = "skj.archive.pageSize";
// Svartid på så mange dage eller mere vises med fersken-farve
const SLOW_REPLY_DAYS = 5;

function initials(name) {
    return name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("");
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

// Felterne søgningen matcher på. Beskeden og medarbejderen vises ikke som tekst i rækken, men kan søges på.
function searchValues(archived) {
    return [
        "#" + archived.archivedRequestId,
        fullName(archived),
        archived.customerEmail,
        archived.customerPhoneNumber,
        archived.requestBody,
        archived.employeeName
    ];
}

// Værdien en kolonne sorteres efter. Rå værdier, ikke de viste tekster:
// datoer som tidsstempler, svartid som antal dage, og manglende værdier som null/NaN, så de kommer sidst.
function sortValue(archived, key) {
    switch (key) {
        case "id":
            return archived.archivedRequestId;
        case "name":
            return fullName(archived);
        case "email":
            return archived.customerEmail;
        case "received":
            return Date.parse(archived.dateTimeReceived);
        case "replied":
            return Date.parse(archived.dateTimeReplied);
        case "replyTime":
            return replyDays(archived.dateTimeReceived, archived.dateTimeReplied);
        case "employee":
            return archived.employeeName;
        default:
            return null;
    }
}

// Bygger hele arkiv-viewet inde i det element routeren giver os
export async function renderArchive(app) {
    app.innerHTML = dashboardShell("archive", `
        <div class="archive-head">
            <div>
                <h1>Arkiv</h1>
                <p class="archive-head__sub">Besvarede forespørgsler. De kan kun læses.</p>
            </div>
            <p class="archive-head__total" hidden></p>
        </div>
        ${statusMarkup()}
        <input type="search" class="table-search" aria-label="Søg i arkivet" placeholder="Søg på navn, e-mail, medarbejder ..." hidden>
        <div class="archive-table-wrap" hidden>
            <table class="request-table request-table--archive">
                <thead>
                    <tr>
                        <th><button type="button" class="sort-button" data-sort="id">ID</button></th>
                        <th><button type="button" class="sort-button" data-sort="name">Navn</button></th>
                        <th><button type="button" class="sort-button" data-sort="email">E-mail</button></th>
                        <th><button type="button" class="sort-button" data-sort="received">Modtaget</button></th>
                        <th><button type="button" class="sort-button" data-sort="replied">Besvaret</button></th>
                        <th><button type="button" class="sort-button" data-sort="replyTime">Svartid</button></th>
                        <th><button type="button" class="sort-button" data-sort="employee">Besvaret af</button></th>
                        <th><span class="sr-only">Åbn</span></th>
                    </tr>
                </thead>
                <tbody id="archive-table-body"></tbody>
            </table>
        </div>
        <p class="request-table__no-matches" role="status" hidden></p>
        ${pagerMarkup({ id: "archive", label: "Sider i arkivet", sizes: PAGE_SIZES })}

        <dialog class="dialog request-dialog request-dialog--archive" aria-labelledby="archive-dialog-title">
            ${dialogHeaderMarkup({ titleId: "archive-dialog-title" })}
            <ol class="archive-timeline archive-timeline--centered">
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
            <section class="request-dialog__message request-dialog__message--with-note" aria-labelledby="archive-dialog-message-title">
                <h3 id="archive-dialog-message-title">Besked fra kunden</h3>
                ${noteToggleMarkup({ id: "archive-note" })}
                <p class="request-dialog__body" data-field="body"></p>
                ${noteCardMarkup({ id: "archive-note" })}
            </section>
            <section class="request-dialog__message request-dialog__reply" aria-labelledby="archive-dialog-reply-title" hidden>
                <h3 id="archive-dialog-reply-title">Vores svar</h3>
                <p class="request-dialog__reply-subject" data-field="reply-subject"></p>
                <p class="request-dialog__body" data-field="reply-body"></p>
            </section>
            <div class="request-dialog__actions request-dialog__actions--archive">
                <span class="read-only-note">${ICONS.lock()}Arkiverede forespørgsler kan ikke redigeres, men noten kan.</span>
                <div class="request-dialog__buttons">
                    <button type="button" class="dash-button dash-button--secondary" data-action="copy">Kopiér e-mail</button>
                    <button type="button" class="dash-button dash-button--secondary" data-action="close">Luk</button>
                </div>
            </div>
        </dialog>
    `);

    fetchUnreadCount()
        .then(count => setInboxBadge(app, count))
        .catch(error => console.error(error));

    const total = app.querySelector(".archive-head__total");
    const searchInput = app.querySelector(".table-search");
    const tableWrap = app.querySelector(".archive-table-wrap");
    const table = tableWrap.querySelector(".request-table");
    const tableBody = app.querySelector("#archive-table-body");
    const noMatches = app.querySelector(".request-table__no-matches");
    const pagerNav = app.querySelector(".pager");
    const status = statusMessage(app.querySelector("#status"), [searchInput, tableWrap, pagerNav, total]);
    const dialog = setUpArchiveDialog(app.querySelector(".request-dialog--archive"));

    // Hele arkivet (fyldes når det er hentet)
    let archive = [];
    // De forespørgsler der matcher søgningen, i den valgte rækkefølge. Pageren viser et udsnit af dem.
    let matching = [];
    // Det brugeren har valgt i søgefeltet og kolonneoverskrifterne
    const controls = {query: "", sortKey: null, direction: "ascending"};

    function renderRows(archivedRequests) {
        tableBody.replaceChildren();
        for (const archived of archivedRequests) {
            const row = document.createElement("tr");
            makeRowActivatable(row, () => dialog.open(archived));

            const chevron = document.createElement("td");
            chevron.className = "request-table__chevron";
            chevron.innerHTML = ICONS.chevronRight();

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

    const pager = createPager(pagerNav, {
        sizes: PAGE_SIZES,
        storageKey: PAGE_SIZE_KEY,
        scrollTarget: app.querySelector(".dash-main"),
        onPage: (start, end) => renderRows(matching.slice(start, end))
    });

    // Søger og sorterer i hele arkivet og viser side 1 af resultatet.
    // Uden resultater skjules tabel og sidevælger, og linjen med søgeteksten vises i stedet.
    function applyControls() {
        matching = filterAndSort(archive, {...controls, searchValues, sortValue});

        const hasMatches = matching.length > 0;
        tableWrap.hidden = !hasMatches;
        pagerNav.hidden = !hasMatches;
        noMatches.hidden = hasMatches;

        if (hasMatches) {
            pager.setTotal(matching.length);
        } else {
            // Søgeteksten er brugerens input, så den sættes med textContent og aldrig innerHTML
            noMatches.textContent = `Ingen arkiverede forespørgsler matcher »${controls.query.trim()}«.`;
        }
    }

    // Hele arkivet hentes én gang. Siderne laves ud fra listen her i browseren.
    try {
        archive = await fetchArchive();
    } catch (error) {
        status.show("Kan ikke hente arkivet. Prøv venligst igen.");
        console.error(error);
        return;
    }

    if (archive.length === 0) {
        status.show("Arkivet er tomt. Forespørgsler havner her, når de er besvaret.");
        return;
    }

    total.textContent = `${archive.length} i alt`;
    status.showContent();
    applyControls();

    setUpSearch(searchInput, query => {
        controls.query = query;
        applyControls();
    });

    setUpSortButtons(table.tHead, ({sortKey, direction}) => {
        controls.sortKey = sortKey;
        controls.direction = direction;
        applyControls();
    });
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
    const body = dialog.querySelector('[data-field="body"]');
    const replySection = dialog.querySelector(".request-dialog__reply");
    const replySubject = dialog.querySelector('[data-field="reply-subject"]');
    const replyBody = dialog.querySelector('[data-field="reply-body"]');
    const copyButton = dialog.querySelector('[data-action="copy"]');
    // Den interne note kan stadig ændres i arkivet. Gemmes automatisk ligesom i indbakken.
    const notes = setUpNotePanel(dialog, {
        save: (archived, note) => saveArchivedNote(archived.archivedRequestId, note)
    });
    dialog.addEventListener("close", () => notes.flush());

    let current = null;
    let copyResetTimer = null;

    setupDialogClose(dialog, { closeSelector: '.request-dialog__close, [data-action="close"]' });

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
            renderFirstRead(firstRead, firstReadStep, archived.dateTimeFirstRead, "Ikke registreret");

            renderEmail(emailLink, archived.customerEmail);
            renderPhone(phone, archived.customerPhoneNumber);

            replyTime.textContent = replyDaysText(replyDays(archived.dateTimeReceived, archived.dateTimeReplied));
            employee.textContent = archived.employeeName ?? "Ukendt";
            body.textContent = archived.requestBody;
            notes.load(archived);

            // Svaret der blev sendt fra indbakken. Ældre arkiverede forespørgsler har intet gemt svar.
            replySection.hidden = !archived.replyBody;
            replySubject.textContent = archived.replySubject ?? "";
            // Svar med formatering er HTML (renset på serveren og igen her). Ældre svar er almindelig tekst.
            const isHtml = looksLikeHtml(archived.replyBody);
            replyBody.classList.toggle("request-dialog__body--rich", isHtml);
            if (isHtml) {
                replyBody.innerHTML = sanitizeRichText(archived.replyBody);
            } else {
                replyBody.textContent = archived.replyBody ?? "";
            }

            dialog.showModal();
        }
    };
}
