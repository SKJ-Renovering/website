"use strict"

import { formatDate, fullName } from "../utils/format.js";
import { dashboardShell, initDashboardRail, setInboxBadge } from "../components/dashboard-rail.js";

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

// Henter alle requests der ikke er besvaret endnu
async function fetchRequests() {
    const response = await fetch("/api/employee/requests");
    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }
    return response.json();
}

// Sletter en request
async function deleteRequest(id) {
    const response = await fetch("/api/employee/requests/" + id, {method: "DELETE"});
    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }
}

// Markerer en request som læst eller ulæst i databasen
    async function setReadStatus(requestId, isRead) {
        const action = isRead ? "read" : "unread";
        const response = await fetch(`/api/employee/requests/${requestId}/${action}`, {
            method: "PATCH"
        });
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
    }

// Opdaterer kundens oplysninger på en request
async function updateRequest(id, dto) {
    const response = await fetch(`/api/employee/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dto)
    });
    if (!response.ok) {
        const error = new Error("HTTP " + response.status);
        error.status = response.status; // så kalderen kan skelne en 400 fra andre fejl
        throw error;
    }
}

// Navnene på de felter der kan redigeres - samme som name-attributterne i formularen
const FIELDS = [
    "customerFirstName",
    "customerLastName",
    "customerEmail",
    "customerPhoneNumber",
    "requestBody"
];

// Bygger hele dashboard-viewet inde i det element routeren giver os
    export async function renderDashboard(app) {
        app.innerHTML = dashboardShell("inbox", `
        <h1>Efterspørgsler</h1>
        <p id="status">Indlæser...</p>
        <div class="table-scroll">
        <table class="request-table" hidden>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Navn</th>
                    <th>Email</th>
                    <th>Telefon</th>
                    <th>Modtaget</th>
                    <th></th>
                </tr>
            </thead>
            <tbody id="request-table-body"></tbody>
        </table>
        </div>

        <div class="row-menu" role="menu" aria-label="Handlinger" hidden>
            <button type="button" class="row-menu__item" role="menuitem" data-action="edit">Redigér</button>
            <button type="button" class="row-menu__item row-menu__item--danger" role="menuitem" data-action="delete">Slet</button>
        </div>

        <dialog class="request-dialog detail-dialog" aria-labelledby="request-dialog-title">
            <div class="request-dialog__header">
                <div>
                    <h2 id="request-dialog-title"></h2>
                    <div class="request-dialog__meta"></div>
                </div>
                <div class="request-dialog__header-actions">
                    <button type="button" class="request-dialog__edit" data-action="edit" aria-label="Redigér efterspørgsel" title="Redigér">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                            <path d="M12 20h9"></path>
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
                        </svg>
                    </button>
                    <button type="button" class="request-dialog__close" aria-label="Luk" title="Luk">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                            <path d="M18 6 6 18M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
            </div>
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
            <section class="request-dialog__message" aria-labelledby="request-dialog-message-title">
                <h3 id="request-dialog-message-title">Besked fra kunden</h3>
                <p class="request-dialog__body"></p>
            </section>
            <div class="request-dialog__actions">
                <button type="button" class="request-dialog__button request-dialog__button--secondary" data-action="unread">Markér som ulæst</button>
                <a class="request-dialog__button request-dialog__button--primary" data-action="reply">Svar via e-mail</a>
            </div>
        </dialog>
        
        <dialog class="request-dialog edit-dialog" aria-labelledby="edit-dialog-title">
            <div class="request-dialog__header">
                <div>
                    <h2 id="edit-dialog-title">Rediger forespørgsel</h2>
                    <div class="request-dialog__meta"></div>
                </div>
                <button type="button" class="request-dialog__close" aria-label="Luk">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
                </button>
            </div>
            <form class="edit-dialog__form" autocomplete="off">
                <div class="edit-dialog__fields">
                    <div class="request-form__row">
                        <label>Fornavn
                            <input name="customerFirstName" required maxlength="100">
                        </label>
                        <label>Efternavn
                            <input name="customerLastName" required maxlength="100">
                        </label>
                    </div>
                    <div class="request-form__row">
                        <label>E-mail
                            <input type="email" name="customerEmail" required maxlength="254">
                        </label>
                        <label>Telefon (valgfrit)
                            <input type="tel" name="customerPhoneNumber" maxlength="30" pattern="\\+?[0-9 ]+">
                        </label>
                    </div>
                    <label>Beskrivelse
                        <textarea name="requestBody" rows="6" required maxlength="5000"></textarea>
                    </label>
                    <p class="request-form__status" role="status"></p>
                </div>
                <div class="request-dialog__actions">
                    <button type="button" class="request-dialog__button request-dialog__button--secondary" data-action="cancel">Annuller</button>
                    <button type="submit" class="request-dialog__button request-dialog__button--primary">Gem</button>
                </div>
            </form>
        </dialog>
    `);

        initDashboardRail(app);

        const status = app.querySelector("#status");
        const table = app.querySelector(".request-table");
        const tableBody = app.querySelector("#request-table-body");

        // Tallet på Indbakke i skinnen følger de ulæste rækker i tabellen
        const updateBadge = () => setInboxBadge(app, tableBody.querySelectorAll("tr.unread").length);
        const detailDialog = setUpDetailDialog(app.querySelector(".detail-dialog"), updateBadge, editRequest);
        const editDialog = setUpEditDialog(app.querySelector(".edit-dialog"), refreshRow, removeRow);

        function editRequest(request, row) {
            editDialog.open(request, row);
        }

        // Removes a row from the table and shows the empty state if it was the last one
        function removeRow(row) {
            row.remove();
            updateBadge();
            if (tableBody.children.length === 0) {
                table.hidden = true;
                status.textContent = "Ingen aktive efterspørgsler lige nu.";
                status.hidden = false;
            }
        }

        async function handleDelete(request, row) {
            if (!confirm("Er du sikker på, at du vil slette denne efterspørgsel?")) {
                return;
            }
            try {
                await deleteRequest(request.requestId);
                removeRow(row);
            } catch (error) {
                console.error(error);
            }
        }

        function refreshRow(request, row) {
            rowValues(request).forEach((value, i) => {
                row.cells[i].textContent = value;
            });
        }

        const rowMenu = setUpRowMenu(app.querySelector(".row-menu"), {
            onEdit: editRequest,
            onDelete: handleDelete
        });

        try {
            const requests = await fetchRequests();

            if (requests.length === 0) {
                status.textContent = "Ingen aktive efterspørgsler lige nu.";
                return;
            }

            for (const request of requests) {
                const row = document.createElement("tr");
                row.tabIndex = 0;
                row.classList.toggle("unread", !request.isRead);

                row.addEventListener("click", () => detailDialog.open(request, row));
                row.addEventListener("keydown", (event) => {
                    // Kun når selve rækken har fokus - ikke når man trykker Enter på slet-knappen
                    if (event.target !== row) return;
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        detailDialog.open(request, row);
                    }
                });

                for (const value of rowValues(request)) {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                }
                const actionCell = document.createElement("td");
                actionCell.className = "request-table__actions";
                const menuButton = document.createElement("button");
                menuButton.type = "button";
                menuButton.className = "row-menu-trigger";
                menuButton.setAttribute("aria-haspopup", "menu");
                menuButton.setAttribute("aria-expanded", "false");
                menuButton.setAttribute("aria-label", "Handlinger for forespørgsel #" + request.requestId);
                menuButton.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="12" cy="19" r="2"></circle></svg>`;
                menuButton.addEventListener("click", (event) => {
                    // Stopper klikket fra at "boble" op til rækken, som ellers åbner pop-uppen
                    event.stopPropagation();
                    rowMenu.toggle(menuButton, request, row);
                });
                actionCell.appendChild(menuButton);
                row.appendChild(actionCell);

                tableBody.appendChild(row);
            }

            status.hidden = true;
            table.hidden = false;
            updateBadge();

        } catch (error) {
            status.textContent = "Kan ikke finde efterspørgsler. Prøv venligst igen.";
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

// Pop-up der viser én request. Åbning markerer den som læst.
    function setUpDetailDialog(dialog, onReadStatusChange, onEdit) {
        const title = dialog.querySelector("#request-dialog-title");
        const meta = dialog.querySelector(".request-dialog__meta");
        const emailLink = dialog.querySelector('[data-field="email"]');
        const phone = dialog.querySelector('[data-field="phone"]');
        const received = dialog.querySelector('[data-field="received"]');
        const firstRead = dialog.querySelector('[data-field="first-read"]');
        const firstReadStep = dialog.querySelector('[data-step="first-read"]');
        const id = dialog.querySelector('[data-field="id"]');
        const body = dialog.querySelector(".request-dialog__body");
        const replyLink = dialog.querySelector('[data-action="reply"]');
        const unreadButton = dialog.querySelector('[data-action="unread"]');

        let current = null;

        function updateMeta() {
            const readText = current.request.isRead ? "Læst" : "Ulæst";
            meta.textContent = `Forespørgsel #${current.request.requestId} · ${readText}`;
        }

        // "Læst første gang" i tidslinjen. Står tom (hul prik) indtil forespørgslen er åbnet.
        function updateTimeline() {
            const {request} = current;
            received.textContent = formatDate(request.dateTimeReceived);
            const hasFirstRead = Boolean(request.dateTimeFirstRead);
            firstRead.textContent = hasFirstRead ? formatDate(request.dateTimeFirstRead) : "Ikke læst endnu";
            firstReadStep.classList.toggle("archive-timeline__step--missing", !hasFirstRead);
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
            onEdit(request, row);
        });

        dialog.querySelector(".request-dialog__close").addEventListener("click", () => dialog.close());

        // Klik på den mørke baggrund uden for pop-uppen lukker den
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) dialog.close();
        });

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

                emailLink.textContent = request.customerEmail;
                emailLink.href = "mailto:" + encodeURIComponent(request.customerEmail);

                phone.replaceChildren();
                if (request.customerPhoneNumber) {
                    const phoneLink = document.createElement("a");
                    phoneLink.textContent = request.customerPhoneNumber;
                    phoneLink.href = "tel:" + request.customerPhoneNumber.replace(/\s/g, "");
                    phone.appendChild(phoneLink);
                } else {
                    phone.textContent = "Ikke oplyst";
                }

                updateTimeline();
                id.textContent = "#" + request.requestId;
                body.textContent = request.requestBody;

                const subject = encodeURIComponent("Vedr. din forespørgsel til SKJ Renovering");
                replyLink.href = `mailto:${encodeURIComponent(request.customerEmail)}?subject=${subject}`;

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
    const status = dialog.querySelector(".request-form__status");
    const meta = dialog.querySelector(".request-dialog__meta");
    const saveButton = form.querySelector('button[type="submit"]');
    const cancelButton = form.querySelector('[data-action="cancel"]');

    let current = null;

    function clearStatus() {
        status.textContent = "";
        delete status.dataset.state;
    }

    // Kører uanset hvordan pop-uppen lukkes (knap, baggrund eller Esc)
    dialog.addEventListener("close", () => {
        clearStatus();
        current = null;
    });

    // ✕, Annuller og klik på den mørke baggrund lukker pop-uppen, men ikke mens der gemmes.
    dialog.querySelector(".request-dialog__close").addEventListener("click", () => {
        if (saveButton.disabled) return;
        dialog.close();
    });

    cancelButton.addEventListener("click", () => {
        if (saveButton.disabled) return;
        dialog.close();
    });

    dialog.addEventListener("click", (event) => {
        if (saveButton.disabled) return;
        if (event.target === dialog) dialog.close();
    });

    // Esc lukker ikke pop-uppen, mens der gemmes
    dialog.addEventListener("cancel", (event) => {
        if (saveButton.disabled) event.preventDefault();
    });

    // Samme regler som trimOrNull / normalizeEmail på serveren, da PATCH svarer 204 uden body
    function normalize(dto) {
        const clean = {};
        for (const name of FIELDS) {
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
        delete status.dataset.state;
        status.textContent = "Gemmer...";

        const dto = Object.fromEntries(new FormData(form));

        try {
            await updateRequest(request.requestId, dto);
            Object.assign(request, normalize(dto));
            onSaved(request, row);
            dialog.close();
        } catch (error) {
            status.dataset.state = "error";
            if (error.status === 400) {
                status.textContent = "Nogle felter er ikke udfyldt korrekt. Tjek dem og prøv igen.";
            } else if (error.status === 404) {
                status.textContent = "Forespørgslen findes ikke længere og er fjernet fra listen.";
                saveButton.hidden = true;
                onGone(row);
            } else {
                status.textContent = "Noget gik galt. Prøv venligst igen senere.";
            }
            console.error(error);
        } finally {
            saveButton.disabled = false;
        }
    });

    return {
        open(request, row) {
            current = {request, row};

            clearStatus();
            saveButton.hidden = false;

            meta.textContent = `Forespørgsel #${request.requestId}`;

            for (const name of FIELDS) {
                form.elements[name].value = request[name] ?? "";
            }

            dialog.showModal();
            dialog.focus();
        }
    };
}
