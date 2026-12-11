import { formatDate, fullName } from "../utils/format.js";
import { fetchInboxRequests, deleteRequest, setReadStatus, updateRequest, saveNote } from "../utils/api.js";
import { setupDialogClose, makeRowActivatable, setStatus, textCell, statusMessage, statusMarkup } from "../utils/dom.js";
import { dashboardShell, setInboxBadge } from "../components/dashboard-rail.js";
import { ICONS } from "../components/icons.js";
import { dialogHeaderMarkup, renderEmail, renderPhone, renderFirstRead } from "../components/request-details.js";
import { CUSTOMER_FIELDS, FORM_MESSAGES, customerFieldsMarkup } from "../components/customer-fields.js";
import { showFieldErrors, clearFieldErrors } from "../utils/field-errors.js";
import { filterAndSort, setUpSearch, setUpSortButtons } from "../utils/table-controls.js";
import { replyPanelMarkup, replyPreviewMarkup, setUpReplyComposer } from "../components/reply-composer.js";
import { pagerMarkup, createPager } from "../components/pager.js";
import { noteToggleMarkup, noteCardMarkup, setUpNotePanel } from "../components/note-panel.js";

// Samme valgmuligheder som i arkivet, men indbakken husker sit eget valg
const PAGE_SIZES = [15, 25, 50];
const PAGE_SIZE_KEY = "skj.inbox.pageSize";

// Teksterne til rækkens fem celler, i samme rækkefølge som kolonnerne
function rowValues(request) {
    return [
        request.requestId,
        fullName(request),
        request.customerEmail,
        request.customerPhoneNumber ?? "N/A",
        formatDate(request.dateTimeReceived)
    ];
}

// Felterne søgningen matcher på, også beskeden der ikke vises i tabellen
function searchValues(request) {
    return [
        request.requestId,
        fullName(request),
        request.customerEmail,
        request.customerPhoneNumber,
        request.requestBody
    ];
}

// Værdien en kolonne sorteres efter. Rå værdier, ikke de viste tekster:
// manglende telefon er null (kommer sidst), og datoen er et tidsstempel, så den sorteres efter tid.
function sortValue(request, key) {
    switch (key) {
        case "id":
            return request.requestId;
        case "name":
            return fullName(request);
        case "email":
            return request.customerEmail;
        case "phone":
            return request.customerPhoneNumber;
        case "received":
            return Date.parse(request.dateTimeReceived);
        default:
            return null;
    }
}

// Fanerne i indbakken. Den valgte står i adressen (?vis=ulaeste),
// så links fra fx oversigten kan åbne en bestemt fane direkte.
const VIEWS = ["alle", "ulaeste", "laeste"];
const DEFAULT_VIEW = "alle";

// Læser fanen fra adressen. En ukendt eller manglende værdi giver "alle".
function viewFromUrl() {
    const view = new URLSearchParams(window.location.search).get("vis");
    return VIEWS.includes(view) ? view : DEFAULT_VIEW;
}

// Skriver fanen i adressen uden et nyt punkt i historikken, så tilbage-knappen forlader indbakken.
// "alle" fjerner parameteren, så den almindelige adresse stadig er /dashboard.
function saveViewInUrl(view) {
    const url = new URL(window.location.href);
    if (view === DEFAULT_VIEW) {
        url.searchParams.delete("vis");
    } else {
        url.searchParams.set("vis", view);
    }
    history.replaceState(null, "", url);
}

// Forespørgslen der skal åbnes med det samme (?aaben=12, fx fra oversigten).
// Parameteren fjernes fra adressen igen, så en genindlæsning ikke åbner den en gang til.
function takeRequestIdToOpen() {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("aaben");
    if (value === null) return null;
    url.searchParams.delete("aaben");
    history.replaceState(null, "", url);
    const id = Number(value);
    return Number.isInteger(id) ? id : null;
}

// Om en forespørgsel hører til fanen. "alle" viser alt.
function matchesView(request, view) {
    switch (view) {
        case "ulaeste":
            return !request.isRead;
        case "laeste":
            return request.isRead;
        default:
            return true;
    }
}

// Ordene for fanens forespørgsler i beskederne, fx "Ingen ulæste forespørgsler."
const VIEW_NOUNS = {alle: "forespørgsler", ulaeste: "ulæste forespørgsler", laeste: "læste forespørgsler"};

// Teksterne i boksen, når en fane er tom uden søgning. Alle-fanen kommer aldrig herhen:
// er der ingen forespørgsler overhovedet, viser status-beskeden EMPTY_TEXT i stedet.
function emptyTabTexts(view, total) {
    const subject = total === 1 ? "Den eneste aktive forespørgsel" : `Alle ${total} aktive forespørgsler`;
    const state = view === "ulaeste" ? "læst" : (total === 1 ? "ulæst" : "ulæste");
    return {
        title: `Ingen ${VIEW_NOUNS[view]}.`,
        text: `${subject} er ${state}.`
    };
}

// Bygger hele dashboard-viewet inde i det element routeren giver os
export async function renderDashboard(app) {
    app.innerHTML = dashboardShell("inbox", `
        <div class="archive-head">
            <h1>Forespørgsler</h1>
            <p class="archive-head__total" hidden></p>
        </div>
        ${statusMarkup()}
        <input type="search" class="table-search" aria-label="Søg i forespørgsler" placeholder="Søg på navn, e-mail, telefon ..." hidden>
        <div class="inbox-tabs" role="group" aria-label="Vis forespørgsler" hidden>
            <button type="button" class="inbox-tabs__tab" data-view="alle" aria-pressed="false">Alle <span class="inbox-tabs__count" data-count="alle"></span></button>
            <button type="button" class="inbox-tabs__tab" data-view="ulaeste" aria-pressed="false">Ulæste <span class="inbox-tabs__count" data-count="ulaeste"></span></button>
            <button type="button" class="inbox-tabs__tab" data-view="laeste" aria-pressed="false">Læste <span class="inbox-tabs__count" data-count="laeste"></span></button>
        </div>
        <div class="table-scroll">
        <table class="request-table" hidden>
            <thead>
                <tr>
                    <th><button type="button" class="sort-button" data-sort="id">ID</button></th>
                    <th><button type="button" class="sort-button" data-sort="name">Navn</button></th>
                    <th><button type="button" class="sort-button" data-sort="email">E-mail</button></th>
                    <th><button type="button" class="sort-button" data-sort="phone">Telefon</button></th>
                    <th><button type="button" class="sort-button" data-sort="received">Modtaget</button></th>
                    <th></th>
                </tr>
            </thead>
            <tbody id="request-table-body"></tbody>
        </table>
        </div>
        <div class="request-empty" role="status" hidden>
            <span class="request-empty__icon" aria-hidden="true">${ICONS.check()}</span>
            <p class="request-empty__title"></p>
            <p class="request-empty__text"></p>
            <button type="button" class="dash-button dash-button--secondary request-empty__button" data-action="show-all">Vis alle</button>
        </div>
        <p class="request-table__no-matches" role="status" hidden><span class="request-table__no-matches-text"></span> <button type="button" class="request-table__show-all" data-action="show-all">Søg i alle</button></p>
        ${pagerMarkup({id: "inbox", label: "Sider i indbakken", sizes: PAGE_SIZES})}

        <div class="row-menu" role="menu" aria-label="Handlinger" hidden>
            <button type="button" class="row-menu__item" role="menuitem" data-action="edit">Redigér</button>
            <button type="button" class="row-menu__item row-menu__item--danger" role="menuitem" data-action="delete">Slet</button>
        </div>

        <dialog class="dialog request-dialog detail-dialog" aria-labelledby="request-dialog-title">
            ${dialogHeaderMarkup({
        titleId: "request-dialog-title",
        actions: `<button type="button" class="icon-button request-dialog__edit" data-action="edit" aria-label="Redigér forespørgsel" title="Redigér">${ICONS.edit()}</button>`
            + `<button type="button" class="icon-button request-dialog__delete" data-action="delete" aria-label="Slet forespørgsel" title="Slet">${ICONS.trash()}</button>`
    })}
            <div class="request-tabs" role="tablist" aria-label="Visning">
                <button type="button" class="request-tabs__tab" role="tab" id="request-tab-details" aria-controls="request-panel-details" aria-selected="true" data-tab="details">Forespørgsel</button>
                <button type="button" class="request-tabs__tab" role="tab" id="request-tab-reply" aria-controls="request-panel-reply" aria-selected="false" tabindex="-1" data-tab="reply">Skriv svar</button>
            </div>
            <div class="request-tabs__panel" role="tabpanel" id="request-panel-details" aria-labelledby="request-tab-details">
                <ol class="archive-timeline archive-timeline--centered">
                    <li><span class="archive-timeline__label">Modtaget</span><span data-field="received"></span></li>
                    <li data-step="first-read"><span class="archive-timeline__label">Læst første gang</span><span data-field="first-read"></span></li>
                    <li class="archive-timeline__step--missing"><span class="archive-timeline__label">Besvaret</span><span>Ikke besvaret endnu</span></li>
                </ol>
                <dl class="request-dialog__details">
                    <div><dt>E-mail</dt><dd><a data-field="email"></a></dd></div>
                    <div><dt>Telefon</dt><dd data-field="phone"></dd></div>
                    <div><dt>Forespørgsels-ID</dt><dd data-field="id"></dd></div>
                </dl>
                <section class="request-dialog__message request-dialog__message--with-note" aria-labelledby="request-dialog-message-title">
                    <h3 id="request-dialog-message-title">Besked fra kunden</h3>
                    ${noteToggleMarkup({id: "inbox-note"})}
                    <p class="request-dialog__body"></p>
                    ${noteCardMarkup({id: "inbox-note"})}
                </section>
                <div class="request-dialog__actions">
                    <button type="button" class="dash-button dash-button--secondary" data-action="unread">Markér som ulæst</button>
                    <button type="button" class="dash-button dash-button--primary" data-action="reply">Skriv svar</button>
                </div>
            </div>
            <div class="request-tabs__panel" role="tabpanel" id="request-panel-reply" aria-labelledby="request-tab-reply" hidden>
                ${replyPanelMarkup()}
            </div>
        </dialog>

        ${replyPreviewMarkup()}

        <div class="toast" role="status" hidden>
            <span class="toast__text"></span>
            <a href="/dashboard/arkiv" data-link class="toast__link">Se i arkivet</a>
            <button type="button" class="toast__close" aria-label="Luk besked">${ICONS.close(16)}</button>
        </div>

        <dialog class="dialog request-dialog edit-dialog" aria-labelledby="edit-dialog-title">
            ${dialogHeaderMarkup({titleId: "edit-dialog-title", title: "Redigér forespørgsel"})}
            <form class="form edit-dialog__form" autocomplete="off">
                <div class="edit-dialog__fields">
                    ${customerFieldsMarkup({descriptionLabel: "Beskrivelse"})}
                    <p class="form-status" role="status"></p>
                </div>
                <div class="request-dialog__actions">
                    <button type="button" class="dash-button dash-button--secondary" data-action="cancel">Annuller</button>
                    <button type="submit" class="dash-button dash-button--primary">Gem</button>
                </div>
            </form>
        </dialog>
    `);

    const table = app.querySelector(".request-table");
    const tableBody = app.querySelector("#request-table-body");
    const searchInput = app.querySelector(".table-search");
    const noMatches = app.querySelector(".request-table__no-matches");
    const total = app.querySelector(".archive-head__total");
    const pagerNav = app.querySelector(".pager");
    const viewTabs = app.querySelector(".inbox-tabs");
    const emptyTab = app.querySelector(".request-empty");
    const noMatchesText = noMatches.querySelector(".request-table__no-matches-text");
    const searchAllButton = noMatches.querySelector('[data-action="show-all"]');
    const status = statusMessage(app.querySelector("#status"), [searchInput, viewTabs, table, pagerNav, total]);
    const EMPTY_TEXT = "Ingen aktive forespørgsler lige nu.";

    // Alle rækker med deres forespørgsel, i serverens rækkefølge (nyeste først)
    const entries = [];
    // Det brugeren har valgt i søgefeltet, kolonneoverskrifterne og fanerne
    const controls = {query: "", sortKey: null, direction: "ascending", view: viewFromUrl()};

    // Retter adressen, hvis ?vis= var ugyldig, så den passer med den fane der vises
    saveViewInUrl(controls.view);
    const requestIdToOpen = takeRequestIdToOpen();

    // Tallene på fanerne og på Indbakke i skinnen. Tælles fra entries, ikke fra DOM'en,
    // så rækker der er skjult (anden fane eller side) også tæller med.
    function updateCounts() {
        const unread = entries.filter(entry => !entry.request.isRead).length;
        const counts = {alle: entries.length, ulaeste: unread, laeste: entries.length - unread};

        for (const span of viewTabs.querySelectorAll("[data-count]")) {
            span.textContent = counts[span.dataset.count];
        }
        viewTabs.querySelector('[data-count="ulaeste"]').classList.toggle("inbox-tabs__count--unread", unread > 0);
        setInboxBadge(app, unread);
    }

    const toast = setUpToast(app.querySelector(".toast"));

    // Når en forespørgsel bliver læst eller ulæst, opdateres kun tallene. applyControls() kaldes
    // bevidst ikke, så rækken bliver i fanen, indtil man skifter fane. Ellers ville den forsvinde,
    // så snart man lukker pop-uppen. Redigering og sletning kalder applyControls() og filtrerer igen.
    const detailDialog = setUpDetailDialog(app.querySelector(".detail-dialog"), {
        onReadStatusChange: updateCounts,
        onEdit: editRequest,
        onDelete: handleDelete,
        previewDialog: app.querySelector(".reply-preview"),
        // Svaret er sendt og forespørgslen arkiveret på serveren: fjern rækken og sig det
        onReplySent(request, row) {
            removeRow(row);
            toast.show(`Svar sendt til ${fullName(request)}. Forespørgslen er flyttet til Arkiv.`);
        }
    });

    const editDialog = setUpEditDialog(app.querySelector(".edit-dialog"), refreshRow, removeRow);

    // Åbnes redigeringen fra pop-uppen med forespørgslen (fromDetail), kommer man tilbage til den
    // bagefter, både efter Gem og Annuller. Fra tre-prikker-menuen lander man i listen som før.
    function editRequest(request, row, {fromDetail = false} = {}) {
        editDialog.open(request, row, {
            onClosed: fromDetail ? () => detailDialog.open(request, row) : null
        });
    }

    // Fjerner en række fra tabellen og viser den tomme tilstand, hvis det var den sidste
    function removeRow(row) {
        const index = entries.findIndex(entry => entry.row === row);
        if (index !== -1) entries.splice(index, 1);

        row.remove();
        updateCounts();
        updateTotal();

        if (entries.length === 0) {
            noMatches.hidden = true;
            emptyTab.hidden = true;
            status.show(EMPTY_TEXT);
        } else {
            applyControls({keepPage: true});
        }
    }

    function updateTotal() {
        total.textContent = `${entries.length} i alt`;
    }

    // Returnerer true, hvis forespørgslen blev slettet (så pop-uppen ved, om den skal lukke)
    async function handleDelete(request, row) {
        if (!confirm("Er du sikker på, at du vil slette denne forespørgsel?")) {
            return false;
        }
        try {
            await deleteRequest(request.requestId);
            removeRow(row);
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    function refreshRow(request, row) {
        rowValues(request).forEach((value, i) => {
            row.cells[i].textContent = value;
        });
        applyControls({keepPage: true});
    }

    // De rækker der matcher søgningen, i den valgte rækkefølge. Pageren viser et udsnit af dem.
    let matching = [];

    // Viser kun rækkerne på den aktuelle side.
    // Rækkerne genbruges (skjules og flyttes), så menuen og pop-upperne stadig peger på dem.
    function renderPage(start, end) {
        const pageEntries = matching.slice(start, end);
        const pageSet = new Set(pageEntries);
        for (const entry of entries) {
            entry.row.hidden = !pageSet.has(entry);
        }

        // `append` flytter de eksisterende rækker. De synlige ender sidst,
        // så :last-child (ingen bundkant) rammer den nederste synlige række.
        tableBody.append(...pageEntries.map(entry => entry.row));
    }

    const pager = createPager(pagerNav, {
        sizes: PAGE_SIZES,
        storageKey: PAGE_SIZE_KEY,
        scrollTarget: app.querySelector(".dash-main"),
        onPage: renderPage
    });

    // Filtrerer på fane og søgning, sorterer, og viser så side 1 (ny fane/søgning/sortering)
    // eller bliver på samme side (keepPage, efter redigering eller sletning).
    function applyControls({keepPage = false} = {}) {
        const inView = entries.filter(entry => matchesView(entry.request, controls.view));
        matching = filterAndSort(inView, {
            ...controls,
            searchValues: entry => searchValues(entry.request),
            sortValue: (entry, key) => sortValue(entry.request, key)
        });

        const hasMatches = matching.length > 0;
        pagerNav.hidden = !hasMatches;
        updateEmptyState();

        if (hasMatches) {
            pager.setTotal(matching.length, {keepPage});
        } else {
            renderPage(0, 0);
        }
    }

    // Når tabellen er tom, vises enten boksen (fanen er tom) eller en linje (søgningen giver intet).
    // Søgeteksten er brugerens input, så den sættes med textContent og aldrig innerHTML.
    function updateEmptyState() {
        const isEmpty = matching.length === 0;
        const query = controls.query.trim();
        const tabIsEmpty = isEmpty && query === "";

        emptyTab.hidden = !tabIsEmpty;
        table.hidden = isEmpty;
        noMatches.hidden = !(isEmpty && query !== "");

        if (tabIsEmpty) {
            const {title, text} = emptyTabTexts(controls.view, entries.length);
            emptyTab.querySelector(".request-empty__title").textContent = title;
            emptyTab.querySelector(".request-empty__text").textContent = text;
        } else if (isEmpty) {
            noMatchesText.textContent = `Ingen ${VIEW_NOUNS[controls.view]} matcher »${query}«.`;
            searchAllButton.hidden = controls.view === DEFAULT_VIEW;
        }
    }

    // Markerer den valgte fane. aria-pressed bruges både af skærmlæsere og af CSS'en.
    function updateViewTabs() {
        for (const button of viewTabs.querySelectorAll("[data-view]")) {
            button.setAttribute("aria-pressed", String(button.dataset.view === controls.view));
        }
    }

    // Skifter fane: husker valget i adressen og viser side 1 af den nye fane
    function setView(view) {
        controls.view = view;
        saveViewInUrl(view);
        updateViewTabs();
        applyControls();
    }

    const rowMenu = setUpRowMenu(app.querySelector(".row-menu"), {
        onEdit: editRequest,
        onDelete: handleDelete
    });

    try {
        const requests = await fetchInboxRequests();

        if (requests.length === 0) {
            status.show(EMPTY_TEXT);
            if (requestIdToOpen !== null) toast.show("Forespørgslen er ikke længere i indbakken. Den kan være besvaret eller slettet.");
            return;
        }

        for (const request of requests) {
            const row = document.createElement("tr");
            row.classList.toggle("unread", !request.isRead);
            makeRowActivatable(row, () => detailDialog.open(request, row));

            row.append(...rowValues(request).map(value => textCell(value)));

            const actionCell = document.createElement("td");
            actionCell.className = "request-table__actions";
            const menuButton = document.createElement("button");
            menuButton.type = "button";
            menuButton.className = "row-menu-trigger";
            menuButton.setAttribute("aria-haspopup", "menu");
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Handlinger for forespørgsel #" + request.requestId);
            menuButton.innerHTML = ICONS.moreVertical();
            menuButton.addEventListener("click", (event) => {
                // Stopper klikket fra at "boble" op til rækken, som ellers åbner pop-uppen
                event.stopPropagation();
                rowMenu.toggle(menuButton, request, row);
            });
            actionCell.appendChild(menuButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
            entries.push({request, row});
        }

        status.showContent();
        updateViewTabs();
        updateCounts();
        updateTotal();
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

        // Én lytter på hele gruppen i stedet for én pr. knap, ligesom sorteringsknapperne
        viewTabs.addEventListener("click", event => {
            const button = event.target.closest("button[data-view]");
            if (!button || button.dataset.view === controls.view) return;
            setView(button.dataset.view);
        });

        // "Vis alle" og "Søg i alle" skifter begge til Alle, og søgeteksten bliver stående.
        // Knappen forsvinder bagefter, så fokus flyttes til Alle-fanen i stedet for at gå tabt.
        for (const button of app.querySelectorAll('[data-action="show-all"]')) {
            button.addEventListener("click", () => {
                setView(DEFAULT_VIEW);
                viewTabs.querySelector(`[data-view="${DEFAULT_VIEW}"]`).focus();
            });
        }

        // Kom man fra en række i oversigten, åbnes netop den forespørgsel
        if (requestIdToOpen !== null) {
            const entry = entries.find(entry => entry.request.requestId === requestIdToOpen);
            if (entry) {
                detailDialog.open(entry.request, entry.row);
            } else {
                toast.show("Forespørgslen er ikke længere i indbakken. Den kan være besvaret eller slettet.");
            }
        }

    } catch (error) {
        status.show("Kan ikke finde forespørgsler. Prøv venligst igen.");
        console.error(error);
    }
}

// Tre-prikker-menuen. Der findes kun én menu på siden, som flyttes hen til den knap man trykker på.
// Den bruger position: fixed, så den ikke bliver skåret af tabellens overflow: hidden.
function setUpRowMenu(menu, {onEdit, onDelete}) {
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    let current = null; // {trigger, request, row}

    function close({returnFocus = false} = {}) {
        if (!current) return;
        menu.hidden = true;
        current.trigger.setAttribute("aria-expanded", "false");
        if (returnFocus) current.trigger.focus();
        current = null;
    }

    function open(trigger, request, row) {
        current = {trigger, request, row};
        trigger.setAttribute("aria-expanded", "true");
        menu.hidden = false;

        // Placer menuen under knappen (eller over, hvis der ikke er plads nedenunder)
        const rect = trigger.getBoundingClientRect();
        let top = rect.bottom + 4;
        if (top + menu.offsetHeight > window.innerHeight - 8) {
            top = rect.top - menu.offsetHeight - 4;
        }
        menu.style.top = top + "px";
        menu.style.left = Math.max(8, rect.right - menu.offsetWidth) + "px";

        items[0].focus();
    }

    menu.addEventListener("click", (event) => {
        const item = event.target.closest('[role="menuitem"]');
        if (!item || !current) return;
        const {request, row} = current;
        close({returnFocus: true});
        if (item.dataset.action === "edit") onEdit(request, row);
        if (item.dataset.action === "delete") onDelete(request, row);
    });

    // Piletaster flytter mellem punkterne, Escape lukker
    menu.addEventListener("keydown", (event) => {
        const index = items.indexOf(document.activeElement);
        if (event.key === "ArrowDown") {
            event.preventDefault();
            items[(index + 1) % items.length].focus();
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            items[(index - 1 + items.length) % items.length].focus();
        } else if (event.key === "Escape") {
            event.preventDefault();
            close({returnFocus: true});
        } else if (event.key === "Tab") {
            close();
        }
    });

    // Klik udenfor, scroll eller ændring af vinduesstørrelse lukker menuen
    document.addEventListener("click", (event) => {
        if (current && !menu.contains(event.target)) close();
    });
    window.addEventListener("scroll", () => close(), true);
    window.addEventListener("resize", () => close());

    return {
        toggle(trigger, request, row) {
            if (current && current.trigger === trigger) {
                close({returnFocus: true});
            } else {
                close();
                open(trigger, request, row);
            }
        }
    };
}

// Pop-up der viser én request, med fanerne "Forespørgsel" og "Skriv svar". Åbning markerer den som læst.
function setUpDetailDialog(dialog, {onReadStatusChange, onEdit, onDelete, previewDialog, onReplySent}) {
    const details = dialog.querySelector("#request-panel-details");
    const title = dialog.querySelector("#request-dialog-title");
    const meta = dialog.querySelector(".request-dialog__meta");
    const emailLink = details.querySelector('[data-field="email"]');
    const phone = details.querySelector('[data-field="phone"]');
    const received = details.querySelector('[data-field="received"]');
    const firstRead = details.querySelector('[data-field="first-read"]');
    const firstReadStep = details.querySelector('[data-step="first-read"]');
    const id = details.querySelector('[data-field="id"]');
    const body = details.querySelector(".request-dialog__body");
    const unreadButton = details.querySelector('[data-action="unread"]');

    let current = null;

    const tabs = setUpTabs(dialog.querySelector(".request-tabs"));
    const composer = setUpReplyComposer(dialog.querySelector("#request-panel-reply"), previewDialog, {
        onSent(request, row) {
            dialog.close();
            onReplySent(request, row);
        }
    });

    // Den interne note: knap ved "Besked fra kunden", seddel i højre side. Gemmes automatisk; request.note opdateres, når den er gemt.
    const notes = setUpNotePanel(details, {
        save: (request, note) => saveNote(request.requestId, note)
    });
    // Gem noten med det samme, når man forlader den: pop-uppen lukkes eller man skifter til "Skriv svar"
    // (så noten er gemt, før forespørgslen arkiveres og noten kopieres med)
    dialog.addEventListener("close", () => notes.flush());
    dialog.querySelector(".request-tabs").addEventListener("click", () => notes.flush());
    dialog.querySelector(".request-tabs").addEventListener("keydown", () => notes.flush());

    details.querySelector('[data-action="reply"]').addEventListener("click", () => {
        notes.flush();
        tabs.select("reply");
        composer.focus();
    });

    function updateMeta() {
        const readText = current.request.isRead ? "Læst" : "Ulæst";
        meta.textContent = `Forespørgsel #${current.request.requestId} · ${readText}`;
    }

    // "Læst første gang" i tidslinjen. Står tom (hul prik) indtil forespørgslen er åbnet.
    function updateTimeline() {
        const {request} = current;
        received.textContent = formatDate(request.dateTimeReceived);
        renderFirstRead(firstRead, firstReadStep, request.dateTimeFirstRead, "Ikke læst endnu");
    }

    async function changeReadStatus(isRead) {
        const {request, row} = current;
        await setReadStatus(request.requestId, isRead);
        request.isRead = isRead;
        // Samme regel som på serveren: sættes ved første læsning, nulstilles ved "Markér som ulæst"
        if (!isRead) {
            request.dateTimeFirstRead = null;
        } else if (!request.dateTimeFirstRead) {
            request.dateTimeFirstRead = new Date().toISOString();
        }
        row.classList.toggle("unread", !isRead);
        updateMeta();
        updateTimeline();
        onReadStatusChange();
    }

    dialog.querySelector('[data-action="edit"]').addEventListener("click", () => {
        const {request, row} = current;
        dialog.close();
        onEdit(request, row, {fromDetail: true});
    });

    // Pop-uppen bliver åben, hvis man fortryder eller sletningen fejler
    dialog.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        const {request, row} = current;
        if (await onDelete(request, row)) {
            dialog.close();
        }
    });

    setupDialogClose(dialog, { closeSelector: ".request-dialog__close" });

    unreadButton.addEventListener("click", async () => {
        try {
            await changeReadStatus(false);
            dialog.close();
        } catch (error) {
            console.error(error);
        }
    });

    return {
        async open(request, row) {
            current = {request, row};

            title.textContent = fullName(request);
            updateMeta();

            renderEmail(emailLink, request.customerEmail);
            renderPhone(phone, request.customerPhoneNumber);

            updateTimeline();
            id.textContent = "#" + request.requestId;
            body.textContent = request.requestBody;

            composer.load(request, row);
            notes.load(request);
            tabs.select("details"); // starter altid på selve forespørgslen

            dialog.showModal();
            dialog.focus();

            if (!request.isRead) {
                try {
                    await changeReadStatus(true);
                } catch (error) {
                    console.error(error);
                }
            }
        }
    };
}

function setUpEditDialog(dialog, onSaved, onGone) {
    const form = dialog.querySelector(".edit-dialog__form");
    const status = dialog.querySelector(".form-status");
    const meta = dialog.querySelector(".request-dialog__meta");
    const saveButton = form.querySelector('button[type="submit"]');

    let current = null;
    // Kaldes når pop-uppen lukker, fx for at vise forespørgslen igen (se editRequest)
    let onClosed = null;

    // Kører uanset hvordan pop-uppen lukkes (Gem, Annuller, ✕, baggrund eller Esc)
    dialog.addEventListener("close", () => {
        setStatus(status);
        current = null;
        const callback = onClosed;
        onClosed = null;
        if (callback) callback();
    });

    // ✕, Annuller, Esc og klik på den mørke baggrund lukker pop-uppen, men ikke mens der gemmes.
    setupDialogClose(dialog, {
        closeSelector: '.request-dialog__close, [data-action="cancel"]',
        canClose: () => !saveButton.disabled
    });

    // Samme regler som trimOrNull / normalizeEmail på serveren, da PATCH svarer 204 uden body
    function normalize(dto) {
        const clean = {};
        for (const name of CUSTOMER_FIELDS) {
            const value = (dto[name] ?? "").trim();
            clean[name] = value === "" ? null : value;
        }
        if (clean.customerEmail) clean.customerEmail = clean.customerEmail.toLowerCase();
        return clean;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // uden denne laver browseren en GET, der lægger kundens oplysninger i URL'en og genindlæser siden

        if (!current) return;
        const {request, row} = current; // gemmes, da "close" nulstiller current

        saveButton.disabled = true; // undgår dobbelte afsendelser, mens vi venter
        setStatus(status, "Gemmer...");

        const dto = Object.fromEntries(new FormData(form));

        try {
            await updateRequest(request.requestId, dto);
            Object.assign(request, normalize(dto));
            onSaved(request, row);
            dialog.close();
        } catch (error) {
            if (error.status === 400) {
                setStatus(status, FORM_MESSAGES.invalid, "error");
                showFieldErrors(form, error.errors);
            } else if (error.status === 404) {
                setStatus(status, "Forespørgslen findes ikke længere og er fjernet fra listen.", "error");
                saveButton.hidden = true;
                onClosed = null; // forespørgslen er væk, så der er intet at vende tilbage til
                onGone(row);
            } else {
                setStatus(status, FORM_MESSAGES.failed, "error");
            }
            console.error(error);
        } finally {
            saveButton.disabled = false;
        }
    });

    return {
        open(request, row, {onClosed: callback = null} = {}) {
            current = {request, row};
            onClosed = callback;

            setStatus(status);
            clearFieldErrors(form); // markeringer fra sidste gang pop-uppen var åben
            saveButton.hidden = false;

            meta.textContent = `Forespørgsel #${request.requestId}`;

            for (const name of CUSTOMER_FIELDS) {
                form.elements[name].value = request[name] ?? "";
            }

            dialog.showModal();
            dialog.focus();
        }
    };
}

// Fanerne i pop-uppen. Klik eller piletaster skifter fane; kun den valgte fane kan nås med Tab.
function setUpTabs(tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];

    function select(name) {
        for (const tab of tabs) {
            const selected = tab.dataset.tab === name;
            tab.setAttribute("aria-selected", String(selected));
            tab.tabIndex = selected ? 0 : -1;
            document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
        }
    }

    tablist.addEventListener("click", (event) => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) select(tab.dataset.tab);
    });

    tablist.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const index = tabs.indexOf(document.activeElement);
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(index + step + tabs.length) % tabs.length];
        select(next.dataset.tab);
        next.focus();
    });

    return { select };
}

// Kort besked nederst til højre, fx "Svar sendt". Forsvinder af sig selv efter nogle sekunder.
function setUpToast(toast) {
    const text = toast.querySelector(".toast__text");
    let timer = null;

    const hide = () => {
        clearTimeout(timer);
        toast.hidden = true;
    };

    toast.querySelector(".toast__close").addEventListener("click", hide);
    toast.querySelector(".toast__link").addEventListener("click", hide);

    return {
        show(message) {
            text.textContent = message;
            toast.hidden = false;
            clearTimeout(timer);
            timer = setTimeout(hide, 8000);
        }
    };
}
