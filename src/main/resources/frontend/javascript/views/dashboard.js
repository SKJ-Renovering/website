"use strict"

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

// Formaterer "2026-11-26T10:00:00" til dansk dato/tid
    function formatDate(dateString) {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleString("da-DK", {
            dateStyle: "short",
            timeStyle: "short"
        });
    }

    function fullName(request) {
        return request.customerFirstName + " " + request.customerLastName;
    }

// Bygger hele dashboard-viewet inde i det element routeren giver os
    export async function renderDashboard(app) {
        app.innerHTML = `
        <h1>Efterspørgsler</h1>
        <p id="status">Indlæser...</p>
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

        <dialog class="request-dialog" aria-labelledby="request-dialog-title">
            <div class="request-dialog__header">
                <div>
                    <h2 id="request-dialog-title"></h2>
                    <div class="request-dialog__meta"></div>
                </div>
                <button type="button" class="request-dialog__close" aria-label="Luk">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
                </button>
            </div>
            <dl class="request-dialog__details">
                <div><dt>E-mail</dt><dd><a data-field="email"></a></dd></div>
                <div><dt>Telefon</dt><dd data-field="phone"></dd></div>
                <div><dt>Modtaget</dt><dd data-field="received"></dd></div>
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
    `;

        const status = app.querySelector("#status");
        const table = app.querySelector(".request-table");
        const tableBody = app.querySelector("#request-table-body");
        const dialog = setUpDialog(app.querySelector(".request-dialog"));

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

                row.addEventListener("click", () => dialog.open(request, row));
                row.addEventListener("keydown", (event) => {
                    // Kun når selve rækken har fokus - ikke når man trykker Enter på slet-knappen
                    if (event.target !== row) return;
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        dialog.open(request, row);
                    }
                });

                const values = [
                    request.requestId,
                    fullName(request),
                    request.customerEmail,
                    request.customerPhoneNumber,
                    formatDate(request.dateTimeReceived)
                ];

                for (const value of values) {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "N/A";
                    row.appendChild(cell);
                }
                const actionCell = document.createElement("td");
                const deleteButton = document.createElement("button");
                deleteButton.textContent = "Slet";
                deleteButton.addEventListener("click", async (event) => {
                    // Stopper klikket fra at "boble" op til rækken, som ellers åbner pop-uppen
                    event.stopPropagation();
                    if (!confirm("Er du sikker på, at du vil slette denne efterspørgsel?")) {
                        return;
                    }
                    try {
                        await deleteRequest(request.requestId);
                        row.remove();
                    } catch (error) {
                        console.error(error);
                    }
                });
                actionCell.appendChild(deleteButton);
                row.appendChild(actionCell);

                tableBody.appendChild(row);
            }

            status.hidden = true;
            table.hidden = false;

        } catch (error) {
            status.textContent = "Kan ikke finde efterspørgsler. Prøv venligst igen.";
            console.error(error);
        }
    }

// Pop-up der viser én request. Åbning markerer den som læst.
    function setUpDialog(dialog) {
        const title = dialog.querySelector("#request-dialog-title");
        const meta = dialog.querySelector(".request-dialog__meta");
        const emailLink = dialog.querySelector('[data-field="email"]');
        const phone = dialog.querySelector('[data-field="phone"]');
        const received = dialog.querySelector('[data-field="received"]');
        const id = dialog.querySelector('[data-field="id"]');
        const body = dialog.querySelector(".request-dialog__body");
        const replyLink = dialog.querySelector('[data-action="reply"]');
        const unreadButton = dialog.querySelector('[data-action="unread"]');

        let current = null;

        function updateMeta() {
            const readText = current.request.isRead ? "Læst" : "Ulæst";
            meta.textContent = `Forespørgsel #${current.request.requestId} · ${readText}`;
        }

        async function changeReadStatus(isRead) {
            const {request, row} = current;
            await setReadStatus(request.requestId, isRead);
            request.isRead = isRead;
            row.classList.toggle("unread", !isRead);
            updateMeta();
        }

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

                received.textContent = formatDate(request.dateTimeReceived);
                id.textContent = "#" + request.requestId;
                body.textContent = request.requestBody;

                const subject = encodeURIComponent("Vedr. din forespørgsel til SKJ Renovering");
                replyLink.href = `mailto:${encodeURIComponent(request.customerEmail)}?subject=${subject}`;

                dialog.showModal();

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
