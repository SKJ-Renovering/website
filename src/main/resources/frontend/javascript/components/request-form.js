// Alle knapper med data-open-request-form på siden åbner tilbudsformularen.

import { createRequest } from "../utils/api.js";
import { setupDialogClose, setStatus } from "../utils/dom.js";
import { ICONS } from "./icons.js";
import { FORM_MESSAGES, customerFieldsMarkup } from "./customer-fields.js";
import { showFieldErrors, clearFieldErrors } from "../utils/field-errors.js";

export function requestFormMarkup() {
    return `
        <dialog class="dialog request-form" aria-labelledby="request-form-title">
            <div class="request-form__header">
                <div>
                    <h2 id="request-form-title">Få et uforpligtende tilbud</h2>
                    <p class="request-form__intro">Fortæl os kort om opgaven, så vender vi tilbage hurtigst muligt.</p>
                </div>
                <button type="button" class="icon-button request-form__close" aria-label="Luk">${ICONS.close()}</button>
            </div>
            <div class="request-form__body">
                <form class="form request-form__form">
                    ${customerFieldsMarkup({ autocomplete: true, autofocus: true })}
                    <button type="submit" class="btn">Send forespørgsel</button>
                </form>
                <p class="form-status" role="status" tabindex="-1"></p>
            </div>
        </dialog>
    `;
}

export function initRequestForm(root) {
    const dialog = root.querySelector(".request-form");
    const form = dialog.querySelector(".request-form__form");
    const status = dialog.querySelector(".form-status");
    const submitButton = form.querySelector('button[type="submit"]');
    let sent = false; // så formularen nulstilles, når pop-uppen lukkes efter afsendelse

    root.querySelectorAll("[data-open-request-form]").forEach((button) => {
        button.addEventListener("click", () => dialog.showModal());
    });

    setupDialogClose(dialog, { closeSelector: ".request-form__close" });

    // "close" kommer, uanset om pop-uppen lukkes med knap, baggrund eller Esc
    dialog.addEventListener("close", () => {
        setStatus(status);
        clearFieldErrors(form);
        if (sent) {
            sent = false;
            form.reset();
            form.hidden = false;
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitButton.disabled = true;
        setStatus(status, "Sender...");

        const dto = Object.fromEntries(new FormData(form));

        try {
            await createRequest(dto);
            sent = true;
            form.hidden = true;
            setStatus(status, "Tak for din forespørgsel! Vi vender tilbage hurtigst muligt.", "success");
            status.focus(); // knappen med fokus er lige blevet skjult
        } catch (error) {
            setStatus(status, error.status === 400 ? FORM_MESSAGES.invalid : FORM_MESSAGES.failed, "error");
            if (error.status === 400) showFieldErrors(form, error.errors);
            console.error(error);
        } finally {
            submitButton.disabled = false;
        }
    });
}
