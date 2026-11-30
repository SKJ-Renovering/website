"use strict";

// Pop-up med tilbudsformularen.
//
// Brug:
//   import { requestFormMarkup, initRequestForm } from "../components/request-form.js";
//   html += requestFormMarkup();
//   ... root.innerHTML = html;
//   initRequestForm(root);
//
// Alle knapper med attributten data-open-request-form åbner pop-uppen. Kræver css/request-form.css.

// Sender en ny tilbudsforespørgsel. Returnerer den oprettede forespørgsel ({ requestId, dateTimeReceived }).
async function createRequest(dto) {
    const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dto)
    });
    if (!response.ok) {
        const error = new Error("HTTP " + response.status);
        error.status = response.status; // så kalderen kan skelne en 400 fra andre fejl
        throw error;
    }
    return response.json();
}

export function requestFormMarkup() {
    return `
        <dialog class="request-form" aria-labelledby="request-form-title">
            <div class="request-form__header">
                <div>
                    <h2 id="request-form-title">Få et uforpligtende tilbud</h2>
                    <p class="request-form__intro">Fortæl os kort om opgaven, så vender vi tilbage hurtigst muligt.</p>
                </div>
                <button type="button" class="request-form__close" aria-label="Luk">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
                </button>
            </div>
            <div class="request-form__body">
                <form class="request-form__form">
                    <div class="request-form__row">
                        <label>Fornavn
                            <input name="customerFirstName" required maxlength="100" autocomplete="given-name" autofocus>
                        </label>
                        <label>Efternavn
                            <input name="customerLastName" required maxlength="100" autocomplete="family-name">
                        </label>
                    </div>
                    <div class="request-form__row">
                        <label>E-mail
                            <input type="email" name="customerEmail" required maxlength="254" autocomplete="email">
                        </label>
                        <label>Telefon (valgfrit)
                            <input type="tel" name="customerPhoneNumber" maxlength="30" autocomplete="tel"
                                   pattern="\\+?[0-9 ]+">
                        </label>
                    </div>
                    <label>Beskriv opgaven
                        <textarea name="requestBody" rows="6" required maxlength="5000"></textarea>
                    </label>
                    <button type="submit" class="btn">Send forespørgsel</button>
                </form>
                <p class="request-form__status" role="status" tabindex="-1"></p>
            </div>
        </dialog>
    `;
}

export function initRequestForm(root) {
    const dialog = root.querySelector(".request-form");
    const form = dialog.querySelector(".request-form__form");
    const status = dialog.querySelector(".request-form__status");
    const submitButton = form.querySelector('button[type="submit"]');
    let sent = false; // true når forespørgslen er sendt, så formularen nulstilles ved luk

    // Alle "Få et tilbud"-knapper åbner pop-uppen
    root.querySelectorAll("[data-open-request-form]").forEach((button) => {
        button.addEventListener("click", () => dialog.showModal());
    });

    dialog.querySelector(".request-form__close").addEventListener("click", () => dialog.close());

    // Klik på den mørke baggrund uden for pop-uppen lukker den
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });

    // Kører uanset hvordan pop-uppen lukkes (knap, baggrund eller Esc)
    dialog.addEventListener("close", () => {
        status.textContent = "";
        delete status.dataset.state;
        if (sent) {
            sent = false;
            form.reset();
            form.hidden = false;
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // stopper browserens egen POST, der genindlæser hele siden
        submitButton.disabled = true; // undgår dobbelte afsendelser, mens vi venter
        status.textContent = "Sender...";
        delete status.dataset.state;

        const dto = Object.fromEntries(new FormData(form));

        try {
            await createRequest(dto);
            sent = true;
            form.hidden = true;
            status.dataset.state = "success";
            status.textContent = "Tak for din forespørgsel! Vi vender tilbage hurtigst muligt.";
            status.focus(); // flytter fokus til beskeden, da knappen med fokus lige er skjult
        } catch (error) {
            status.dataset.state = "error";
            status.textContent = error.status === 400 ? "Nogle felter er ikke udfyldt korrekt. Tjek dem og prøv igen."
                : "Noget gik galt. Prøv venligst igen senere.";
            console.error(error);
        } finally {
            submitButton.disabled = false;
        }
    });
}
