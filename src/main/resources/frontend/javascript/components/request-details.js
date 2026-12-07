// Dele der er ens i pop-upperne for en forespørgsel (indbakke og arkiv).

import { formatDate } from "../utils/format.js";
import { ICONS } from "./icons.js";

// Toppen af en pop-up: titel, en lille meta-linje (.request-dialog__meta) og ✕-knap (.request-dialog__close).
// actions er ekstra knapper (HTML), der står til venstre for ✕.
export function dialogHeaderMarkup({ titleId, title = "", actions = "" }) {
    const closeButton = `<button type="button" class="icon-button request-dialog__close" aria-label="Luk" title="Luk">${ICONS.close()}</button>`;
    return `
            <div class="request-dialog__header">
                <div>
                    <h2 id="${titleId}">${title}</h2>
                    <div class="request-dialog__meta"></div>
                </div>
                ${actions ? `<div class="request-dialog__header-actions">${actions}${closeButton}</div>` : closeButton}
            </div>`;
}

// E-mail som mailto-link
export function renderEmail(link, email) {
    link.textContent = email;
    link.href = "mailto:" + encodeURIComponent(email);
}

// Telefonnummer som tel-link, eller "Ikke oplyst" hvis kunden ikke har skrevet et
export function renderPhone(el, phoneNumber) {
    el.replaceChildren();
    if (!phoneNumber) {
        el.textContent = "Ikke oplyst";
        return;
    }
    const link = document.createElement("a");
    link.textContent = phoneNumber;
    link.href = "tel:" + phoneNumber.replace(/\s/g, "");
    el.appendChild(link);
}

// "Læst første gang" i tidslinjen. Mangler tidspunktet, vises emptyText og trinnet som tomt (hul prik).
export function renderFirstRead(textEl, stepEl, dateTimeFirstRead, emptyText) {
    const hasFirstRead = Boolean(dateTimeFirstRead);
    textEl.textContent = hasFirstRead ? formatDate(dateTimeFirstRead) : emptyText;
    stepEl.classList.toggle("archive-timeline__step--missing", !hasFirstRead);
}
